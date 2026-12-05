"use client";
import { Clock, ExternalLink } from "lucide-react";
import type { PaymentView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/client/format";
import { PaymentQr } from "./PaymentQr";
import { formatMmSs } from "./use-countdown";

/** QR + amount + countdown + "Simulate scan (demo)". */
export function WaitingPanel({ payment, msLeft }: { payment: PaymentView; msLeft: number | null }) {
  const openPayPage = () => {
    window.open(payment.payUrl, "_blank", "noopener");
  };

  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center">
      <p className="text-lg font-semibold">Scan to pay</p>
      <PaymentQr qrDataUrl={payment.qrDataUrl} />
      <p className="text-2xl font-semibold">{money(payment.amount)}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-4" aria-hidden />
        Expires in <span className="font-mono tabular-nums">{msLeft === null ? "--:--" : formatMmSs(msLeft)}</span>
      </p>
      <Button type="button" onClick={openPayPage}>
        <ExternalLink aria-hidden />
        Simulate scan (demo)
      </Button>
      <p className="text-xs text-muted-foreground">
        Demo payment. No real money is charged. This page updates automatically.
      </p>
    </div>
  );
}
