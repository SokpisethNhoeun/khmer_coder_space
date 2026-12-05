"use client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Info, Loader2 } from "lucide-react";
import type { PayPageView } from "@shop/core/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FetchError, apiPost } from "@/lib/client/fetcher";
import { money } from "@/lib/client/format";
import { StatusMessage } from "./StatusMessage";

type Phase = "confirming" | "done" | "expired" | "error";

const PURPOSE_LABEL: Record<PayPageView["purpose"], string> = {
  ORDER: "Game top-up order",
  RESELLER_DEPOSIT: "Reseller store deposit",
};

function initialPhase(view: PayPageView): Phase {
  if (view.status === "PENDING") return "confirming";
  return view.status === "EXPIRED" ? "expired" : "done";
}

/** /pay/demo/[token]: shows the payment and confirms it once on mount (demo only). */
export function PayDemoView({ view: initialView, token }: { view: PayPageView; token: string }) {
  const [view, setView] = useState<PayPageView>(initialView);
  const [phase, setPhase] = useState<Phase>(() => initialPhase(initialView));
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initialView.status !== "PENDING") return;
    apiPost<PayPageView>(`/api/pay/demo/${encodeURIComponent(token)}/confirm`, {}, { silent: true })
      .then((res) => {
        setView(res);
        if (res.status === "PENDING") {
          setError("Payment could not be confirmed. Please try again.");
          setPhase("error");
          return;
        }
        setPhase(initialPhase(res));
      })
      .catch((e: unknown) => {
        if (e instanceof FetchError && e.code === "PAYMENT_EXPIRED") {
          setPhase("expired");
          return;
        }
        setError(e instanceof Error ? e.message : "Payment could not be confirmed.");
        setPhase("error");
      });
  }, [initialView.status, token]);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg">{view.merchantName}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-semibold">
              {money(view.amount)} {view.currency}
            </span>
          </div>
          {view.orderCode ? (
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Order</span>
              <span className="font-semibold break-all">{view.orderCode}</span>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Purpose</span>
            <span className="font-semibold">{PURPOSE_LABEL[view.purpose]}</span>
          </div>
        </div>
        <Separator />
        {phase === "confirming" ? (
          <StatusMessage icon={Loader2} spin title="Confirming payment..." />
        ) : null}
        {phase === "done" ? (
          <StatusMessage
            icon={CheckCircle2}
            tone="success"
            title="Paid"
            description="You can close this tab."
          />
        ) : null}
        {phase === "expired" ? (
          <StatusMessage
            icon={Clock}
            tone="muted"
            title="Payment expired"
            description="This payment link has expired. Start a new purchase from the store."
          />
        ) : null}
        {phase === "error" ? (
          <StatusMessage
            icon={AlertCircle}
            tone="destructive"
            title="Payment failed"
            description={error ?? "Payment could not be confirmed."}
          />
        ) : null}
        <p className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Demo payment — no real money is charged. This is not a real KHQR payment.
        </p>
      </CardContent>
    </Card>
  );
}
