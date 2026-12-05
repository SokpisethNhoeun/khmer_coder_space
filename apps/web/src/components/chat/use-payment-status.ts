"use client";
/**
 * Live payment helpers for the chat payment card:
 * - usePaymentStatus: polls GET /api/payments/[id]/status every 2 s (one request at a time, setTimeout chain),
 *   aborts on unmount and stops on a final state.
 * - useOrderOnce: fetches GET /api/orders/[code] once when enabled.
 * - useCountdown: seconds left until an ISO time, ticking every second.
 */
import { useEffect, useState } from "react";
import type { OrderStatusName, OrderView, PaymentStatusName, PaymentView } from "@shop/core/client";
import { apiGet, FetchError } from "@/lib/client/fetcher";

const POLL_MS = 2000;

export type PaymentStatusResponse = { status: PaymentStatusName; orderStatus?: OrderStatusName };
export type OrderDetailResponse = OrderView & { payment: PaymentView | null };

export type PaymentPhase = "waiting" | "delivering" | "delivered" | "failed" | "expired";

/** Map payment + order status to the card phase. */
export function toPhase(s: PaymentStatusResponse | null): PaymentPhase {
  if (!s) return "waiting";
  switch (s.orderStatus) {
    case "DELIVERED":
      return "delivered";
    case "FAILED":
    case "REFUNDED":
      return "failed";
    case "EXPIRED":
    case "CANCELLED":
      return "expired";
    default:
      break;
  }
  if (s.status === "EXPIRED") return "expired";
  if (s.status === "PAID") return "delivering";
  return "waiting";
}

function isFinal(phase: PaymentPhase): boolean {
  return phase === "delivered" || phase === "failed" || phase === "expired";
}

function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

/** Client errors (except rate limiting) will not fix themselves: stop polling. */
function isPermanent(e: unknown): boolean {
  return e instanceof FetchError && e.status >= 400 && e.status < 500 && e.status !== 429;
}

export function usePaymentStatus(paymentId: string): { status: PaymentStatusResponse | null; phase: PaymentPhase } {
  const [status, setStatus] = useState<PaymentStatusResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const schedule = () => {
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };

    async function poll() {
      try {
        const res = await apiGet<PaymentStatusResponse>(
          `/api/payments/${encodeURIComponent(paymentId)}/status`,
          { silent: true, signal: controller.signal },
        );
        if (stopped) return;
        setStatus(res);
        if (isFinal(toPhase(res))) {
          stopped = true;
          return;
        }
        schedule();
      } catch (e) {
        if (stopped || isAbort(e)) return;
        if (isPermanent(e)) {
          stopped = true;
          return;
        }
        schedule();
      }
    }

    void poll();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      controller.abort();
    };
  }, [paymentId]);

  return { status, phase: toPhase(status) };
}

export function useOrderOnce(orderCode: string | undefined, enabled: boolean): OrderDetailResponse | null {
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const shouldFetch = enabled && !!orderCode && order === null;

  useEffect(() => {
    if (!shouldFetch || !orderCode) return;
    const controller = new AbortController();
    apiGet<OrderDetailResponse>(`/api/orders/${encodeURIComponent(orderCode)}`, {
      silent: true,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) setOrder(res);
      })
      .catch(() => {
        // Silent: the card still shows the status line without order details.
      });
    return () => controller.abort();
  }, [shouldFetch, orderCode]);

  return order;
}

function secondsLeft(expiresAt: string | undefined): number | null {
  if (!expiresAt) return null;
  const t = new Date(expiresAt).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((t - Date.now()) / 1000));
}

/** Seconds left until `expiresAt` (null if missing/invalid); stops ticking at 0. */
export function useCountdown(expiresAt: string | undefined): number | null {
  const [left, setLeft] = useState<number | null>(() => secondsLeft(expiresAt));

  useEffect(() => {
    setLeft(secondsLeft(expiresAt));
    if (!expiresAt) return;
    const id = setInterval(() => {
      const next = secondsLeft(expiresAt);
      setLeft(next);
      if (next === null || next <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return left;
}

/** 125 → "02:05". */
export function formatMmSs(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
