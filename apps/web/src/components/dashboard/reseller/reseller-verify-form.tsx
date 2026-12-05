"use client";

import { useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { LoadingButton } from "@/components/ui/loading-button";
import { FetchError, apiPost } from "@/lib/client/fetcher";
import { InlineError } from "./inline-error";
import { OtpCodeInput } from "./otp-code-input";
import { ResellerCard } from "./reseller-card";
import { ResendButton } from "./resend-button";
import { useSecondsCountdown } from "./use-countdown";

const RESEND_SECONDS = 60;

/** Errors raised by registerReseller AFTER the code check — the code is NOT used up (§4.4). */
const RETRY_CODES = new Set(["SLUG_TAKEN", "EMAIL_TAKEN"]);

export function ResellerVerifyForm({ otpId }: { otpId: string | null }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<{ message: string; retry: boolean } | null>(null);
  const busy = useRef(false);
  const { seconds, restart } = useSecondsCountdown(RESEND_SECONDS);

  if (!otpId) {
    return (
      <ResellerCard title="Verify your email" description="This verification link is incomplete or has expired.">
        <Button className="w-full" nativeButton={false} render={<a href="/reseller/register" />}>
          Back to reseller sign up
        </Button>
      </ResellerCard>
    );
  }

  async function submit(value: string) {
    if (busy.current || value.length !== 6) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      await apiPost<{ redirectTo: string }>("/api/reseller/register/verify", { otpId, code: value }, { silent: true });
      window.location.assign("/reseller/pending");
    } catch (e) {
      const retry = e instanceof FetchError && RETRY_CODES.has(e.code);
      setError({ message: e instanceof Error ? e.message : "Something went wrong", retry });
      if (!retry) setCode("");
      busy.current = false;
      setLoading(false);
    }
  }

  async function resend() {
    if (resending || seconds > 0) return;
    setResending(true);
    try {
      const { resendAfter } = await apiPost<{ resendAfter: number }>("/api/reseller/register/resend", { otpId });
      restart(typeof resendAfter === "number" && resendAfter > 0 && resendAfter <= 3600 ? resendAfter : RESEND_SECONDS);
    } catch {
      // fetcher already showed the error toast
    } finally {
      setResending(false);
    }
  }

  return (
    <ResellerCard
      title="Verify your email"
      description="Enter the 6-digit code we sent to your email."
      footer={
        <a href="/reseller/register" className="underline-offset-4 hover:underline">
          Use a different email
        </a>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(code);
        }}
      >
        <FieldGroup>
          <Field className="items-center">
            <OtpCodeInput
              value={code}
              onChange={setCode}
              onComplete={(v) => void submit(v)}
              disabled={loading}
              invalid={!!error && !error.retry}
            />
            <FieldDescription className="text-center">The code expires in 10 minutes.</FieldDescription>
          </Field>
          {error ? (
            <InlineError message={error.message}>
              {error.retry ? (
                <a href="/reseller/register" className="underline underline-offset-4">
                  choose another subdomain
                </a>
              ) : null}
            </InlineError>
          ) : null}
          <Field>
            <LoadingButton type="submit" loading={loading} loadingLabel="Verifying" disabled={code.length !== 6}>
              <ShieldCheck className="size-4" />
              Verify
            </LoadingButton>
            <ResendButton seconds={seconds} loading={resending} onResend={() => void resend()} />
          </Field>
        </FieldGroup>
      </form>
    </ResellerCard>
  );
}
