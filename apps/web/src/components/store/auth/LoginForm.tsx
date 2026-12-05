"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import type { CustomerDTO } from "@shop/core/client";
import { apiPost } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingButton } from "@/components/ui/loading-button";
import { AuthCard } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";

export function LoginForm({
  next,
  googleHref,
  googleError,
}: {
  next: string;
  googleHref: string | null;
  googleError: boolean;
}) {
  const router = useRouter();
  const href = useStorePath();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      await apiPost<{ customer: CustomerDTO }>("/api/customer/login", { email, password });
      router.replace(href(next));
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  const registerHref = next === "/" ? href("/register") : href(`/register?next=${encodeURIComponent(next)}`);

  return (
    <AuthCard
      title="Log in"
      description="Welcome back. Log in to see your orders."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href={registerHref} className="font-semibold text-primary underline-offset-4 hover:underline">
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <FieldGroup>
          {googleError ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>Google sign-in failed. Please try again.</AlertDescription>
            </Alert>
          ) : null}
          {googleHref ? (
            <Field>
              <GoogleButton href={googleHref} />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="login-email">Email</FieldLabel>
            <Input
              id="login-email"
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
            <div className="flex items-center">
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <Link
                href={href("/forgot-password")}
                className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field>
            <LoadingButton type="submit" loading={loading} loadingLabel="Logging in">
              Log in
            </LoadingButton>
          </Field>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
