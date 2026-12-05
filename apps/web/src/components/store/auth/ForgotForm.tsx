"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { apiPost } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingButton } from "@/components/ui/loading-button";
import { AuthCard } from "./AuthCard";
import { OtpInputField } from "./OtpInputField";
import { ResendButton } from "./ResendButton";
import { useResendCountdown } from "./use-resend-countdown";

/** Step 1: email → code sent. Step 2: code + new password (60 s resend). */
export function ForgotForm() {
  const href = useStorePath();
  const [otpId, setOtpId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function onRequest(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await apiPost<{ otpId: string }>("/api/customer/password/forgot", { email });
      setOtpId(res.otpId);
    } catch {
      // error already shown as a toast
    } finally {
      setLoading(false);
    }
  }

  const footer = (
    <Link href={href("/login")} className="underline-offset-4 hover:underline">
      Back to log in
    </Link>
  );

  if (otpId) return <ResetStep otpId={otpId} email={email.trim()} footer={footer} />;

  return (
    <AuthCard title="Forgot password" description="Enter your email and we will send you a reset code." footer={footer}>
      <form onSubmit={onRequest}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field>
            <LoadingButton type="submit" loading={loading} loadingLabel="Sending code">
              Send code
            </LoadingButton>
          </Field>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}

function ResetStep({ otpId, email, footer }: { otpId: string; email: string; footer: React.ReactNode }) {
  const router = useRouter();
  const href = useStorePath();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const busy = useRef(false);
  const { seconds, restart } = useResendCountdown();

  async function onReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current || code.length !== 6) return;
    busy.current = true;
    setLoading(true);
    try {
      await apiPost<{ ok: true }>("/api/customer/password/reset", { otpId, code, newPassword: password });
      sileo.success({ title: "Password updated. Please log in." });
      router.replace(href("/login"));
    } catch {
      busy.current = false;
      setLoading(false);
    }
  }

  async function resend() {
    if (resending || seconds > 0) return;
    setResending(true);
    try {
      const { resendAfter } = await apiPost<{ resendAfter: number }>("/api/otp/resend", {
        otpId,
        purpose: "PASSWORD_RESET",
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
      title="Reset password"
      description={
        <>
          If an account exists for <span className="font-semibold text-foreground">{email}</span>, we sent a code.
        </>
      }
      footer={footer}
    >
      <form onSubmit={onReset}>
        <FieldGroup>
          <Field className="items-center">
            <OtpInputField value={code} onChange={setCode} disabled={loading} />
            <FieldDescription className="text-center">The code expires in 10 minutes.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="reset-password">New password</FieldLabel>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <FieldDescription>At least 8 characters.</FieldDescription>
          </Field>
          <Field>
            <LoadingButton type="submit" loading={loading} loadingLabel="Saving" disabled={code.length !== 6}>
              Set new password
            </LoadingButton>
            <ResendButton seconds={seconds} loading={resending} onResend={() => void resend()} />
          </Field>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
