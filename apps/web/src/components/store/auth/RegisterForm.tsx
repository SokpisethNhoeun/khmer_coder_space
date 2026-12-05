"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingButton } from "@/components/ui/loading-button";
import { AuthCard } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";

export function RegisterForm({ next, googleHref }: { next: string; googleHref: string | null }) {
  const router = useRouter();
  const href = useStorePath();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { otpId } = await apiPost<{ otpId: string; resendAfter: number }>("/api/customer/register", {
        name,
        email,
        password,
      });
      const qs = `id=${encodeURIComponent(otpId)}&email=${encodeURIComponent(email.trim())}&next=${encodeURIComponent(next)}`;
      router.push(href(`/register/verify?${qs}`));
    } catch {
      setLoading(false);
    }
  }

  const loginHref = next === "/" ? href("/login") : href(`/login?next=${encodeURIComponent(next)}`);

  return (
    <AuthCard
      title="Create account"
      description="We will email you a 6-digit code to confirm."
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <FieldGroup>
          {googleHref ? (
            <Field>
              <GoogleButton href={googleHref} />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="register-name">Name</FieldLabel>
            <Input
              id="register-name"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="register-email">Email</FieldLabel>
            <Input
              id="register-email"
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
            <FieldLabel htmlFor="register-password">Password</FieldLabel>
            <Input
              id="register-password"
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
            <LoadingButton type="submit" loading={loading} loadingLabel="Sending code">
              Create account
            </LoadingButton>
          </Field>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
