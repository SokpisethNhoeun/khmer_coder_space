"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Store } from "lucide-react";
import { ResellerGoogleCompleteInput } from "@shop/core/client";
import { FieldDescription, FieldGroup } from "@/components/ui/field";
import { LoadingButton } from "@/components/ui/loading-button";
import { apiPost } from "@/lib/client/fetcher";
import { InlineError } from "./inline-error";
import { applyServerError } from "./server-errors";
import { ReadOnlyField } from "./read-only-field";
import { StoreDetailsFields } from "./store-details-fields";
import { useSlugCheck } from "./use-slug-check";

type In = z.input<typeof ResellerGoogleCompleteInput>;
type Out = z.output<typeof ResellerGoogleCompleteInput>;

const FIELDS = ["phone", "storeName", "slug"] as const;

/** Google path (§4.4): name/email shown read-only (server reads them from the signed cookie). */
export function ResellerGoogleForm({ origin, name, email }: { origin: string; name: string; email: string }) {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(ResellerGoogleCompleteInput),
    mode: "onTouched",
    defaultValues: { phone: "", storeName: "", slug: "" },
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
      await apiPost<{ redirectTo: string }>("/api/reseller/register/complete", v, { silent: true });
      window.location.assign("/reseller/pending");
    } catch (e) {
      // EMAIL_TAKEN has no editable field here → shown in the form-level error box.
      if (applyServerError(e, form.setError, FIELDS).emailTaken) {
        form.setError("root", { message: "This email already has a staff account. Log in at /staff/login" });
      }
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
        <InlineError message={errors.root?.message ?? null} />
        <LoadingButton type="submit" loading={isSubmitting} loadingLabel="Creating your store">
          <Store className="size-4" />
          Create my store
        </LoadingButton>
        <FieldDescription className="text-center">
          Not you? <a href="/reseller/register">Use another account</a>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}
