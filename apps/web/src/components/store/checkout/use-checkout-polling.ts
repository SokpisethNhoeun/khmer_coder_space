"use client";
import { useEffect, useRef, useState } from "react";
import type { OrderStatusName, OrderView, PaymentStatusName, PaymentView } from "@shop/core/client";
import { apiGet } from "@/lib/client/fetcher";
import { isFinal } from "./checkout-state";

type StatusResponse = { status: PaymentStatusName; orderStatus?: OrderStatusName };
type OrderResponse = OrderView & { payment: PaymentView | null };

const POLL_MS = 2000;

/**
 * Polls GET /api/payments/[id]/status every 2 s (one request at a time, setTimeout chain) until a final
 * state or unmount. When the order status changes, refetches GET /api/orders/[code] for deliveryCode/failReason.
 */
export function useCheckoutPolling(initialOrder: OrderView, payment: PaymentView | null) {
  const [order, setOrder] = useState<OrderView>(initialOrder);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusName | null>(payment?.status ?? null);
  const orderStatusRef = useRef<OrderStatusName>(initialOrder.status);

  const paymentId = payment?.id ?? null;
  const code = initialOrder.code;

  useEffect(() => {
    if (!paymentId) return;
    if (isFinal(orderStatusRef.current, payment?.status ?? null)) return;

    let cancelled = false;
    let timer: number | undefined;
    const controller = new AbortController();

    const poll = async () => {
      let done = false;
      try {
        const res = await apiGet<StatusResponse>(`/api/payments/${paymentId}/status`, {
          silent: true,
          signal: controller.signal,
        });
        if (cancelled) return;
        setPaymentStatus(res.status);
        const nextOrderStatus = res.orderStatus ?? orderStatusRef.current;
        if (nextOrderStatus !== orderStatusRef.current) {
          orderStatusRef.current = nextOrderStatus;
          setOrder((o) => ({ ...o, status: nextOrderStatus }));
          try {
            const fresh = await apiGet<OrderResponse>(`/api/orders/${encodeURIComponent(code)}`, {
              silent: true,
              signal: controller.signal,
            });
            if (cancelled) return;
            const { payment: _payment, ...rest } = fresh;
            void _payment;
            orderStatusRef.current = rest.status;
            setOrder(rest);
          } catch {
            // Keep the status from the poll; the next change refetches again.
          }
        }
        done = isFinal(orderStatusRef.current, res.status);
      } catch {
        // Network or transient error: try again on the next tick.
      }
      if (!cancelled && !done) timer = window.setTimeout(poll, POLL_MS);
    };

    timer = window.setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      controller.abort();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [paymentId, code, payment?.status]);

  return { order, paymentStatus };
}
