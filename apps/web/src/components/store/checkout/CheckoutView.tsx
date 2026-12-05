"use client";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import type { OrderView, PaymentView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useStorePath } from "@/lib/client/store-path";
import { deriveState } from "./checkout-state";
import { OrderSummary } from "./OrderSummary";
import { StatusPanel } from "./StatusPanel";
import { useCheckoutPolling } from "./use-checkout-polling";
import { useCountdown } from "./use-countdown";

/** /checkout/[code]: QR + countdown while pending, then live status until a final state. */
export function CheckoutView({ order: initialOrder, payment }: { order: OrderView; payment: PaymentView | null }) {
  const href = useStorePath();
  const { order, paymentStatus } = useCheckoutPolling(initialOrder, payment);
  const msLeft = useCountdown(payment?.expiresAt ?? initialOrder.createdAt);
  const timedOut = payment !== null && msLeft !== null && msLeft <= 0;
  const state = deriveState(order.status, paymentStatus, timedOut);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <Button variant="outline" nativeButton={false} render={<Link href={href("/orders")} />}>
          <ReceiptText aria-hidden />
          My orders
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Order {order.code}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <StatusPanel state={state} order={order} payment={payment} msLeft={msLeft} />
          <Separator />
          <OrderSummary order={order} />
        </CardContent>
      </Card>
    </div>
  );
}
