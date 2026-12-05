"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import { sileo } from "sileo";
import { Password } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/client/fetcher";

const Schema = z
  .object({ password: Password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
type Values = z.infer<typeof Schema>;

/** Google-only customers add a password (POST /api/customer/password). */
export function SetPasswordForm() {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(Schema), defaultValues: { password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(v: Values) {
    try {
      await apiPost("/api/customer/password", { password: v.password });
      sileo.success({ title: "Password added" });
      form.reset();
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        <Field data-invalid={!!errors.confirm}>
          <FieldLabel htmlFor="confirm-password">Confirm password</FieldLabel>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirm}
            {...form.register("confirm")}
          />
          <FieldError errors={[errors.confirm]} />
        </Field>
        <div>
          <Button type="submit" disabled={isSubmitting}>
            <KeyRound className="size-4" />
            Add password
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
