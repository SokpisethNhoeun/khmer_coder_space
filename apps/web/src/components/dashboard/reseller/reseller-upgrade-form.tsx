"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Info, Store } from "lucide-react";
import { ResellerUpgradeInput } from "@shop/core/client";
import { FieldDescription, FieldGroup } from "@/components/ui/field";
import { LoadingButton } from "@/components/ui/loading-button";
import { FetchError, apiPost } from "@/lib/client/fetcher";
import { InlineError } from "./inline-error";
import { ReadOnlyField } from "./read-only-field";
import { StoreDetailsFields } from "./store-details-fields";
import { TextField } from "./text-field";
import { useSlugCheck } from "./use-slug-check";

type In = z.input<typeof ResellerUpgradeInput>;
type Out = z.output<typeof ResellerUpgradeInput>;

/** §4.13 customer → reseller. Name/email read-only; password only (and required) when the account has no Google link. */
export function ResellerUpgradeForm({
  origin,
  name,
  email,
  hasGoogle,
}: {
  origin: string;
  name: string;
  email: string;
  hasGoogle: boolean;
}) {
  const schema = useMemo(
    () =>
      ResellerUpgradeInput.superRefine((v, ctx) => {
        if (!hasGoogle && !v.password) ctx.addIssue({ code: "custom", path: ["password"], message: "Password is required" });
      }),
    [hasGoogle],
  );
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(schema),
    defaultValues: { phone: "", storeName: "", slug: "", password: undefined },
  });
  const { errors, isSubmitting } = form.formState;
  const slugValue = form.watch("slug") ?? "";
  const slugCheck = useSlugCheck(slugValue);
  const [emailTaken, setEmailTaken] = useState(false);

  async function onSubmit(v: Out) {
    if (slugCheck.status === "taken") {
      form.setError("slug", { message: slugCheck.reason ?? "This subdomain is not available" });
      return;
    }
    setEmailTaken(false);
    const body = hasGoogle
      ? { phone: v.phone, storeName: v.storeName, slug: v.slug }
      : { phone: v.phone, storeName: v.storeName, slug: v.slug, password: v.password };
    try {
      await apiPost<{ redirectTo: string }>("/api/reseller/upgrade", body, { silent: true });
      window.location.assign("/reseller/pending");
    } catch (e) {
      if (e instanceof FetchError && e.code === "EMAIL_TAKEN") {
        setEmailTaken(true);
        return;
      }
      if (e instanceof FetchError && e.code === "SLUG_TAKEN") {
        form.setError("slug", { message: e.message });
        return;
      }
      form.setError("root", { message: e instanceof Error ? e.message : "Something went wrong" });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <ReadOnlyField id="name" label="Name" value={name} />
        <ReadOnlyField id="email" label="Email" value={email} />
        <StoreDetailsFields
          origin={origin}
          phone={{ registration: form.register("phone"), error: errors.phone }}
          storeName={{ registration: form.register("storeName"), error: errors.storeName }}
          slug={{ registration: form.register("slug"), error: errors.slug }}
          slugValue={slugValue}
          slugCheck={slugCheck}
        />
        {hasGoogle ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            Your Google account will be linked; password optional.
          </p>
        ) : (
          <TextField
            id="password"
            label="Staff password"
            type="password"
            autoComplete="new-password"
            description="At least 8 characters. Used to log in to your reseller dashboard."
            registration={form.register("password", { setValueAs: (v: string) => (v ? v : undefined) })}
            error={errors.password}
          />
        )}
        {emailTaken ? (
          <InlineError message="This email already has a staff account. Log in at /staff/login">
            <a href="/staff/login" className="underline underline-offset-4">
              Go to staff login
            </a>
          </InlineError>
        ) : null}
        <InlineError message={errors.root?.message ?? null} />
        <LoadingButton type="submit" loading={isSubmitting} loadingLabel="Creating your store">
          <Store className="size-4" />
          Become a reseller
        </LoadingButton>
        <FieldDescription className="text-center">Your customer account and order history stay unchanged.</FieldDescription>
      </FieldGroup>
    </form>
  );
}
