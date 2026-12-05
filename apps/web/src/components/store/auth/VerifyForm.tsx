"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CustomerDTO } from "@shop/core/client";
import { apiPost } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { LoadingButton } from "@/components/ui/loading-button";
import { AuthCard } from "./AuthCard";
import { OtpInputField } from "./OtpInputField";
import { ResendButton } from "./ResendButton";
import { useResendCountdown } from "./use-resend-countdown";

export function VerifyForm({ otpId, email, next }: { otpId: string | null; email: string; next: string }) {
  const router = useRouter();
  const href = useStorePath();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const busy = useRef(false);
  const { seconds, restart } = useResendCountdown();

  const registerHref = next === "/" ? href("/register") : href(`/register?next=${encodeURIComponent(next)}`);

  if (!otpId) {
    return (
      <AuthCard title="Verify your email" description="This verification link is incomplete or has expired.">
        <Button className="w-full" nativeButton={false} render={<Link href={registerHref} />}>
          Back to create account
        </Button>
      </AuthCard>
    );
  }

  async function submit(value: string) {
    if (busy.current || value.length !== 6) return;
    busy.current = true;
    setLoading(true);
    try {
      await apiPost<{ customer: CustomerDTO }>("/api/customer/register/verify", { otpId, code: value });
      router.replace(href(next));
      router.refresh();
    } catch {
      busy.current = false;
      setLoading(false);
      setCode("");
    }
  }

  async function resend() {
    if (resending || seconds > 0) return;
    setResending(true);
    try {
      const { resendAfter } = await apiPost<{ resendAfter: number }>("/api/otp/resend", {
        otpId,
        purpose: "CUSTOMER_SIGNUP",
      });
      restart(resendAfter);
    } catch {
      // error already shown as a toast
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthCard
      title="Verify your email"
      description={
        email ? (
          <>
            Enter the 6-digit code we sent to <span className="font-semibold text-foreground">{email}</span>.
          </>
        ) : (
          "Enter the 6-digit code we sent to your email."
        )
      }
      footer={
        <Link href={registerHref} className="underline-offset-4 hover:underline">
          Use a different email
        </Link>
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
            <OtpInputField value={code} onChange={setCode} onComplete={(v) => void submit(v)} disabled={loading} />
            <FieldDescription className="text-center">The code expires in 10 minutes.</FieldDescription>
          </Field>
          <Field>
            <LoadingButton type="submit" loading={loading} loadingLabel="Verifying" disabled={code.length !== 6}>
              Verify
            </LoadingButton>
            <ResendButton seconds={seconds} loading={resending} onResend={() => void resend()} />
          </Field>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
