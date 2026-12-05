"use client";
import Link from "next/link";
import { Ban, CheckCircle2, Clock, Loader2, RotateCcw, ShoppingCart, XCircle } from "lucide-react";
import type { OrderView, PaymentView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import type { CheckoutState } from "./checkout-state";
import { CopyCode } from "./CopyCode";
import { StatusMessage } from "./StatusMessage";
import { WaitingPanel } from "./WaitingPanel";

function BuyAgain({ order }: { order: OrderView }) {
  const href = useStorePath();
  const target = order.gameSlug
    ? `/game/${encodeURIComponent(order.gameSlug)}?package=${encodeURIComponent(order.productId)}`
    : "/games";
  return (
    <Button nativeButton={false} render={<Link href={href(target)} />}>
      <ShoppingCart aria-hidden />
      Buy again
    </Button>
  );
}

/** One panel per checkout state. */
export function StatusPanel({
  state,
  order,
  payment,
  msLeft,
}: {
  state: CheckoutState;
  order: OrderView;
  payment: PaymentView | null;
  msLeft: number | null;
}) {
  switch (state) {
    case "waiting":
      return payment ? (
        <WaitingPanel payment={payment} msLeft={msLeft} />
      ) : (
        <StatusMessage icon={Clock} title="Waiting for payment" tone="muted" />
      );
    case "delivering":
      return (
        <StatusMessage
          icon={Loader2}
          spin
          title="Paid, delivering..."
          description="Payment received. Your top-up is on its way."
        />
      );
    case "delivered":
      return (
        <StatusMessage
          icon={CheckCircle2}
          tone="success"
          title="Delivered"
          description={order.deliveryCode ? "Your voucher code is ready." : "Your top-up was delivered."}
        >
          {order.deliveryCode ? (
            <div className="w-full max-w-sm text-left">
              <CopyCode code={order.deliveryCode} label="Voucher code" />
            </div>
          ) : null}
        </StatusMessage>
      );
    case "failed":
      return (
        <StatusMessage
          icon={XCircle}
          tone="destructive"
          title="Delivery failed"
          description={order.failReason ?? "The order could not be delivered."}
        >
          <p className="text-sm text-muted-foreground">Your payment will be refunded by the store.</p>
        </StatusMessage>
      );
    case "expired":
      return (
        <StatusMessage
          icon={Clock}
          tone="muted"
          title="Payment expired"
          description="The payment window closed before payment was received."
        >
          <BuyAgain order={order} />
        </StatusMessage>
      );
    case "refunded":
      return (
        <StatusMessage
          icon={RotateCcw}
          tone="muted"
          title="Refunded"
          description="This order was refunded by the store."
        />
      );
    case "cancelled":
      return <StatusMessage icon={Ban} tone="muted" title="Cancelled" description="This order was cancelled." />;
  }
}
