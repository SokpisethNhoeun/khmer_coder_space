"use client";

import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LogIn } from "lucide-react";
import { LoginInput } from "@shop/core/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FetchError, apiPost } from "@/lib/client/fetcher";

type LoginResponse = { role: "ADMIN" | "RESELLER"; redirectTo: string };

/** Staff (admin + reseller) email + password login. Google button is rendered by the server page and passed in. */
export function StaffLoginForm({
  next,
  errorMessage,
  googleSlot,
}: {
  next?: string;
  errorMessage?: string;
  googleSlot?: ReactNode;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginInput>({ resolver: zodResolver(LoginInput), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: LoginInput) {
    setFormError(null);
    try {
      const res = await apiPost<LoginResponse>("/api/auth/login", { ...values, next }, { silent: true });
      window.location.assign(res.redirectTo);
    } catch (e) {
      setFormError(e instanceof FetchError ? e.message : "Something went wrong. Please try again.");
    }
  }

  const shownError = formError ?? errorMessage ?? null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Staff sign in</CardTitle>
          <CardDescription>Admins and resellers sign in here</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {shownError ? (
                <Alert variant="destructive">
                  <CircleAlert className="size-4" />
                  <AlertDescription>{shownError}</AlertDescription>
                </Alert>
              ) : null}
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="staff-email">Email</FieldLabel>
                <Input
                  id="staff-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={!!errors.email}
                  {...form.register("email")}
                />
                <FieldError errors={[errors.email]} />
              </Field>
              <Field data-invalid={!!errors.password}>
                <div className="flex items-center">
                  <FieldLabel htmlFor="staff-password">Password</FieldLabel>
                  <a href="/staff/forgot-password" className="ml-auto text-sm underline-offset-4 hover:underline">
                    Forgot password?
                  </a>
                </div>
                <Input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  {...form.register("password")}
                />
                <FieldError errors={[errors.password]} />
              </Field>
              <Field>
                <Button type="submit" disabled={isSubmitting}>
                  <LogIn className="size-4" />
                  {isSubmitting ? "Signing in..." : "Sign in"}
                </Button>
              </Field>
              {googleSlot ? (
                <>
                  <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">Resellers</FieldSeparator>
                  <Field>
                    {googleSlot}
                    <FieldDescription className="text-center">
                      Google sign-in is for resellers. Admins use email + password.
                    </FieldDescription>
                  </Field>
                </>
              ) : null}
              <FieldDescription className="text-center">
                Want your own store? <a href="/reseller/register">Become a reseller</a>
              </FieldDescription>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
