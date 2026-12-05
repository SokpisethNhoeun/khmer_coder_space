"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { UserPlus } from "lucide-react";
import { ResellerSignupInput } from "@shop/core/client";
import { FieldDescription, FieldGroup, FieldSeparator } from "@/components/ui/field";
import { LoadingButton } from "@/components/ui/loading-button";
import { apiPost } from "@/lib/client/fetcher";
import { InlineError } from "./inline-error";
import { applyServerError } from "./server-errors";
import { StoreDetailsFields } from "./store-details-fields";
import { TextField } from "./text-field";
import { useSlugCheck } from "./use-slug-check";

type In = z.input<typeof ResellerSignupInput>;
type Out = z.output<typeof ResellerSignupInput>;

const FIELDS = ["name", "email", "password", "phone", "storeName", "slug"] as const;

/** Email path (§4.4): POST /api/reseller/register → OTP → /reseller/register/verify?otp=… */
export function ResellerSignupForm({ origin, googleSlot }: { origin: string; googleSlot?: ReactNode }) {
  const router = useRouter();
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(ResellerSignupInput),
    mode: "onTouched",
    defaultValues: { name: "", email: "", password: "", phone: "", storeName: "", slug: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const slugValue = form.watch("slug") ?? "";
  const slugCheck = useSlugCheck(slugValue);

  async function onSubmit(v: Out) {
    if (slugCheck.status === "taken") {
      form.setError("slug", { message: slugCheck.reason ?? "This subdomain is not available" });
      return;
    }
    try {
      const { otpId } = await apiPost<{ otpId: string; resendAfter: number }>("/api/reseller/register", v, { silent: true });
      router.push(`/reseller/register/verify?otp=${encodeURIComponent(otpId)}`);
    } catch (e) {
      applyServerError(e, form.setError, FIELDS);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {googleSlot ? (
          <>
            {googleSlot}
            <FieldSeparator>or</FieldSeparator>
          </>
        ) : null}
        <TextField id="name" label="Full name" autoComplete="name" registration={form.register("name")} error={errors.name} />
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="m@example.com"
          registration={form.register("email")}
          error={errors.email}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description="At least 8 characters."
          registration={form.register("password")}
          error={errors.password}
        />
        <StoreDetailsFields
          origin={origin}
          phone={{ registration: form.register("phone"), error: errors.phone }}
          storeName={{ registration: form.register("storeName"), error: errors.storeName }}
          slug={{ registration: form.register("slug"), error: errors.slug }}
          slugValue={slugValue}
          slugCheck={slugCheck}
        />
        <InlineError message={errors.root?.message ?? null} />
        <LoadingButton type="submit" loading={isSubmitting} loadingLabel="Sending code">
          <UserPlus className="size-4" />
          Create reseller account
        </LoadingButton>
        <FieldDescription className="text-center">We will email you a 6-digit code to confirm your address.</FieldDescription>
      </FieldGroup>
    </form>
  );
}
