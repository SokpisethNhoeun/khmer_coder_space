"use client";
/** Live payment card shown after an approved create_order (§6): QR, amount, countdown, polled status. */
import Link from "next/link";
import { CheckCircle2, Clock, ExternalLink, Loader2, RotateCcw, XCircle } from "lucide-react";
import type { AiDecisionResponse } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/client/format";
import { useStorePath } from "@/lib/client/store-path";
import {
  formatMmSs,
  useCountdown,
  useOrderOnce,
  usePaymentStatus,
  type PaymentPhase,
} from "./use-payment-status";

export type PaymentAttachments = NonNullable<AiDecisionResponse["attachments"]>;

type PaymentCardProps = {
  attachments: PaymentAttachments & { paymentId: string };
};

const PHASE_LABEL: Record<PaymentPhase, string> = {
  waiting: "Waiting for payment",
  delivering: "Paid, delivering…",
  delivered: "Delivered",
  failed: "Failed",
  expired: "Expired",
};

function PhaseIcon({ phase }: { phase: PaymentPhase }) {
  switch (phase) {
    case "waiting":
      return <Clock className="size-4 text-muted-foreground" aria-hidden />;
    case "delivering":
      return <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />;
    case "delivered":
      return <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />;
    case "failed":
      return <XCircle className="size-4 text-destructive" aria-hidden />;
    case "expired":
      return <Clock className="size-4 text-muted-foreground" aria-hidden />;
  }
}

function isSafeQr(src: string | undefined): src is string {
  return typeof src === "string" && src.startsWith("data:image/");
}

function isAbsoluteHttpUrl(url: string | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

export function PaymentCard({ attachments }: PaymentCardProps) {
  const { paymentId, orderCode, qrDataUrl, payUrl, amount, expiresAt } = attachments;
  const href = useStorePath();
  const { phase } = usePaymentStatus(paymentId);
  const left = useCountdown(expiresAt);
  const needsOrder = phase === "delivered" || phase === "failed" || phase === "expired";
  const order = useOrderOnce(orderCode, needsOrder);

  const waiting = phase === "waiting";
  const buyAgainHref = order
    ? href(
        order.gameSlug
          ? `/game/${encodeURIComponent(order.gameSlug)}?package=${encodeURIComponent(order.productId)}`
          : `/?product=${encodeURIComponent(order.productId)}`,
      )
    : null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3 text-sm">
      <div className="flex items-center gap-2 font-semibold">
        <PhaseIcon phase={phase} />
        <span>{PHASE_LABEL[phase]}</span>
      </div>

      {waiting && isSafeQr(qrDataUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element -- data: URL QR, next/image adds nothing here
        <img
          src={qrDataUrl}
          alt="Payment QR code"
          width={180}
          height={180}
          className="mx-auto size-44 rounded-lg border bg-white p-1"
        />
      ) : null}

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
        {amount ? (
          <>
            <dt>Amount</dt>
            <dd className="text-right font-semibold text-foreground">{money(amount)}</dd>
          </>
        ) : null}
        {orderCode ? (
          <>
            <dt>Order</dt>
            <dd className="text-right font-mono text-foreground">{orderCode}</dd>
          </>
        ) : null}
        {waiting && left !== null ? (
          <>
            <dt>Time left</dt>
            <dd className="text-right tabular-nums text-foreground">{left > 0 ? formatMmSs(left) : "Expired"}</dd>
          </>
        ) : null}
      </dl>

      {phase === "delivered" && order?.deliveryCode ? (
        <div className="rounded-lg border px-3 py-2">
          <div className="text-xs text-muted-foreground">Voucher / delivery code</div>
          <div className="font-mono break-all select-all">{order.deliveryCode}</div>
        </div>
      ) : null}

      {phase === "failed" ? (
        <p className="text-muted-foreground">
          {order?.failReason ? `${order.failReason}. ` : ""}Your payment will be refunded.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {waiting && isAbsoluteHttpUrl(payUrl) ? (
          <Button
            size="sm"
            nativeButton={false}
            render={<a href={payUrl} target="_blank" rel="noopener noreferrer" />}
          >
            <ExternalLink aria-hidden />
            Open payment page
          </Button>
        ) : null}
        {phase === "expired" && buyAgainHref ? (
          <Button size="sm" nativeButton={false} render={<Link href={buyAgainHref} />}>
            <RotateCcw aria-hidden />
            Buy again
          </Button>
        ) : null}
        {orderCode ? (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={<Link href={href(`/checkout/${encodeURIComponent(orderCode)}`)} />}
          >
            View order
          </Button>
        ) : null}
      </div>
    </div>
  );
}
