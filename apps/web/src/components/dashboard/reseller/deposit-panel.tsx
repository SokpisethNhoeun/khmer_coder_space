"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Clock, ExternalLink, QrCode, RefreshCw } from "lucide-react";
import type { DepositStatusView, PaymentView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { apiGet, apiPost } from "@/lib/client/fetcher";
import { money } from "@/lib/client/format";
import { formatSeconds, useSecondsUntil } from "./use-countdown";

const POLL_MS = 2000;

/** /reseller/pending: deposit QR + countdown + demo "Simulate scan" + 2 s status polling + "New QR" when expired. */
export function DepositPanel({ initial, storeUrl }: { initial: DepositStatusView; storeUrl: string }) {
  const [payment, setPayment] = useState<PaymentView | null>(initial.payment);
  const [renewing, setRenewing] = useState(false);
  const leaving = useRef(false);
  const renewCount = useRef(0);
  const secondsLeft = useSecondsUntil(payment?.expiresAt);

  // Poll one request at a time; stop on unmount or once the store leaves PENDING_PAYMENT.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();

    const goTo = (path: string) => {
      if (leaving.current) return;
      leaving.current = true;
      stopped = true;
      window.location.assign(path);
    };

    const tick = async () => {
      if (stopped) return;
      const startedAt = renewCount.current;
      try {
        const s = await apiGet<DepositStatusView>("/api/reseller/deposit-status", {
          signal: controller.signal,
          silent: true,
        });
        if (stopped) return;
        if (s.storeStatus === "ACTIVE") return goTo("/dashboard?live=1");
        if (s.storeStatus !== "PENDING_PAYMENT") return goTo("/dashboard");
        // Ignore a response that started before "New QR" replaced the payment.
        if (startedAt === renewCount.current) setPayment(s.payment);
      } catch {
        // transient error: keep polling
      }
      if (!stopped) timer = setTimeout(() => void tick(), POLL_MS);
    };

    if (initial.storeStatus === "ACTIVE") goTo("/dashboard?live=1");
    else timer = setTimeout(() => void tick(), POLL_MS);

    return () => {
      stopped = true;
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [initial.storeStatus]);

  async function newQr() {
    if (renewing) return;
    setRenewing(true);
    try {
      const next = await apiPost<PaymentView>("/api/reseller/deposit-payment", {});
      renewCount.current += 1;
      setPayment(next);
    } catch {
      // fetcher already showed the error toast
    } finally {
      setRenewing(false);
    }
  }

  const paid = payment?.status === "PAID";
  const expired = !payment || payment.status === "EXPIRED" || (!paid && secondsLeft <= 0);
  const showQr = !!payment && !expired && !paid && payment.qrDataUrl.startsWith("data:image/");

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">One-time store deposit</p>
        <p className="text-3xl font-semibold">{payment ? money(payment.amount) : "-"}</p>
      </div>

      {paid ? (
        <p className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-600">
          <CircleCheck className="size-4" /> Payment received. Activating your store...
        </p>
      ) : expired ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center">
          <QrCode className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">This QR code has expired.</p>
          <LoadingButton type="button" loading={renewing} loadingLabel="Creating a new QR" onClick={() => void newQr()}>
            <RefreshCw className="size-4" />
            New QR
          </LoadingButton>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          {showQr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={payment.qrDataUrl}
              alt="Deposit payment QR code"
              width={224}
              height={224}
              className="size-56 rounded-lg border bg-white p-2"
            />
          ) : null}
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" /> Expires in {formatSeconds(secondsLeft)}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <RefreshCw className="size-4 animate-spin" /> Waiting for payment...
          </p>
          <Button
            variant="outline"
            className="w-full"
            nativeButton={false}
            render={<a href={payment.payUrl} target="_blank" rel="noopener noreferrer" />}
          >
            <ExternalLink className="size-4" />
            Simulate scan (demo)
          </Button>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Demo payment for local testing only. This is not a real KHQR payment.
      </p>

      <p className="break-all text-center text-sm">
        Your store will be live at{" "}
        <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
          {storeUrl}
        </a>
      </p>
    </div>
  );
}
