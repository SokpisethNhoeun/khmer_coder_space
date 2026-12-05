"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CircleCheck, KeyRound, Mail } from "lucide-react";
import { sileo } from "sileo";
import { ForgotPasswordInput, OtpCode, Password } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { apiPost } from "@/lib/client/fetcher";

type ForgotValues = z.infer<typeof ForgotPasswordInput>;

const ResetSchema = z
  .object({ code: OtpCode, newPassword: Password, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
type ResetValues = z.infer<typeof ResetSchema>;

const OTP_SLOTS = [0, 1, 2, 3, 4, 5];

type Step = { kind: "email" } | { kind: "code"; email: string; otpId: string } | { kind: "done" };

/** Staff forgot password: email → 6-digit code + new password. Never reveals whether the email exists. */
export function StaffForgotForm() {
  const [step, setStep] = useState<Step>({ kind: "email" });

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Reset password</CardTitle>
          <CardDescription>
            {step.kind === "email" && "Enter your staff email and we will send you a 6-digit code."}
            {step.kind === "code" && "If an account exists, we sent a code. Enter it below with your new password."}
            {step.kind === "done" && "Your password has been changed."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step.kind === "email" && (
            <EmailStep onSent={(email, otpId) => setStep({ kind: "code", email, otpId })} />
          )}
          {step.kind === "code" && (
            <CodeStep
              email={step.email}
              otpId={step.otpId}
              onResent={(otpId) => setStep({ kind: "code", email: step.email, otpId })}
              onBack={() => setStep({ kind: "email" })}
              onDone={() => setStep({ kind: "done" })}
            />
          )}
          {step.kind === "done" && (
            <div className="flex flex-col items-center gap-4 text-center">
              <CircleCheck className="size-10 text-primary" />
              <p className="text-sm text-muted-foreground">You can now sign in with your new password.</p>
              <Button nativeButton={false} render={<a href="/staff/login" />} className="w-full">
                Go to sign in
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {step.kind !== "done" && (
        <p className="text-center text-sm text-muted-foreground">
          Remembered it?{" "}
          <a href="/staff/login" className="underline underline-offset-4">
            Back to sign in
          </a>
        </p>
      )}
    </div>
  );
}

function EmailStep({ onSent }: { onSent: (email: string, otpId: string) => void }) {
  const form = useForm<ForgotValues>({ resolver: zodResolver(ForgotPasswordInput), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ForgotValues) {
    try {
      const res = await apiPost<{ otpId: string }>("/api/auth/password/forgot", values);
      sileo.success({ title: "If an account exists, we sent a code" });
      onSent(values.email, res.otpId);
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field>
          <Button type="submit" disabled={isSubmitting}>
            <Mail className="size-4" />
            {isSubmitting ? "Sending..." : "Send code"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}

function CodeStep({
  email,
  otpId,
  onResent,
  onBack,
  onDone,
}: {
  email: string;
  otpId: string;
  onResent: (otpId: string) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const [resending, setResending] = useState(false);
  const form = useForm<ResetValues>({
    resolver: zodResolver(ResetSchema),
    defaultValues: { code: "", newPassword: "", confirm: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ResetValues) {
    try {
      await apiPost("/api/auth/password/reset", { otpId, code: values.code, newPassword: values.newPassword });
      sileo.success({ title: "Password changed" });
      onDone();
    } catch {
      // fetcher already showed the error toast
    }
  }

  async function resend() {
    setResending(true);
    try {
      const res = await apiPost<{ otpId: string }>("/api/auth/password/forgot", { email });
      form.setValue("code", "");
      sileo.success({ title: "If an account exists, we sent a new code" });
      onResent(res.otpId);
    } catch {
      // fetcher already showed the error toast
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="reset-code">6-digit code</FieldLabel>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <InputOTP
                id="reset-code"
                maxLength={6}
                inputMode="numeric"
                pattern="^[0-9]*$"
                autoComplete="one-time-code"
                autoFocus
                value={field.value}
                onChange={(v) => field.onChange(v.replace(/\D/g, "").slice(0, 6))}
                onBlur={field.onBlur}
                containerClassName="justify-center"
              >
                <InputOTPGroup>
                  {OTP_SLOTS.map((i) => (
                    <InputOTPSlot key={i} index={i} className="size-10 text-base" aria-invalid={!!errors.code || undefined} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            )}
          />
          <FieldDescription className="text-center">Sent to {email} if it belongs to a staff account.</FieldDescription>
          <FieldError errors={[errors.code]} />
        </Field>
        <Field data-invalid={!!errors.newPassword}>
          <FieldLabel htmlFor="reset-password">New password</FieldLabel>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            {...form.register("newPassword")}
          />
          <FieldError errors={[errors.newPassword]} />
        </Field>
        <Field data-invalid={!!errors.confirm}>
          <FieldLabel htmlFor="reset-confirm">Confirm new password</FieldLabel>
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirm}
            {...form.register("confirm")}
          />
          <FieldError errors={[errors.confirm]} />
        </Field>
        <Field>
          <Button type="submit" disabled={isSubmitting}>
            <KeyRound className="size-4" />
            {isSubmitting ? "Saving..." : "Set new password"}
          </Button>
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="size-4" />
              Different email
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={resend} disabled={resending}>
              {resending ? "Sending..." : "Send a new code"}
            </Button>
          </div>
        </Field>
      </FieldGroup>
    </form>
  );
}
