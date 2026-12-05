"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { sileo } from "sileo";
import { HexColor, Name, OptionalUrl } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetcher } from "@/lib/client/fetcher";

/** Same rules as BrandingInput (server), but every field required in the form (strings, "" allowed for optional ones). */
const Schema = z.object({
  name: Name,
  logoUrl: OptionalUrl,
  primaryColor: HexColor,
  welcomeText: z.string().trim().max(300),
});
type Values = z.infer<typeof Schema>;

export type BrandingFormProps = {
  initial: { name: string; logoUrl: string; primaryColor: string; welcomeText: string };
  slug: string;
  storeUrl: string;
  readOnly: boolean;
};

/** Logo preview: plain <img>, hidden when the URL is empty or fails to load. */
function LogoPreview({ url }: { url: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const src = url.trim();
  if (!src || broken) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Logo preview"
      className="bg-muted size-16 rounded-lg border object-contain"
      onError={() => setBroken(true)}
    />
  );
}

/** Branding form → PATCH /api/reseller/branding. Subdomain is fixed (shown read-only). */
export function BrandingForm({ initial, slug, storeUrl, readOnly }: BrandingFormProps) {
  const router = useRouter();
  const form = useForm<Values>({
    resolver: zodResolver(Schema),
    defaultValues: {
      name: initial.name,
      logoUrl: initial.logoUrl,
      primaryColor: initial.primaryColor,
      welcomeText: initial.welcomeText,
    },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const logoUrl = form.watch("logoUrl") ?? "";
  const color = form.watch("primaryColor");
  const colorValid = HexColor.safeParse(color).success;

  async function onSubmit(v: Values) {
    try {
      await fetcher("/api/reseller/branding", {
        method: "PATCH",
        body: { name: v.name, logoUrl: v.logoUrl ?? "", primaryColor: v.primaryColor, welcomeText: v.welcomeText },
      });
      sileo.success({ title: "Branding saved" });
      form.reset(v);
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <fieldset disabled={readOnly || isSubmitting} className="contents">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="branding-slug">Subdomain</FieldLabel>
            <Input id="branding-slug" value={slug} readOnly disabled />
            <FieldDescription>
              Fixed. Your store lives at <span className="break-all">{storeUrl}</span>
            </FieldDescription>
          </Field>

          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="branding-name">Store name</FieldLabel>
            <Input id="branding-name" aria-invalid={!!errors.name} {...form.register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <Field data-invalid={!!errors.logoUrl}>
            <FieldLabel htmlFor="branding-logo">Logo URL</FieldLabel>
            <Input
              id="branding-logo"
              placeholder="https://example.com/logo.png"
              aria-invalid={!!errors.logoUrl}
              {...form.register("logoUrl")}
            />
            <FieldDescription>Leave empty to show your store name instead.</FieldDescription>
            <FieldError errors={[errors.logoUrl]} />
            <LogoPreview url={logoUrl} />
          </Field>

          <Field data-invalid={!!errors.primaryColor}>
            <FieldLabel htmlFor="branding-color">Primary color</FieldLabel>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Pick a color"
                className="h-9 w-12 cursor-pointer rounded-lg border bg-transparent p-1 disabled:cursor-not-allowed"
                value={colorValid ? color : "#2563eb"}
                onChange={(e) => form.setValue("primaryColor", e.target.value, { shouldDirty: true, shouldValidate: true })}
              />
              <Input
                id="branding-color"
                className="max-w-36 font-mono"
                aria-invalid={!!errors.primaryColor}
                {...form.register("primaryColor")}
              />
            </div>
            <FieldError errors={[errors.primaryColor]} />
          </Field>

          <Field data-invalid={!!errors.welcomeText}>
            <FieldLabel htmlFor="branding-welcome">Welcome text</FieldLabel>
            <Textarea id="branding-welcome" rows={3} aria-invalid={!!errors.welcomeText} {...form.register("welcomeText")} />
            <FieldDescription>Up to 300 characters.</FieldDescription>
            <FieldError errors={[errors.welcomeText]} />
          </Field>

          <div>
            <Button type="submit" disabled={readOnly || isSubmitting || !isDirty}>
              <Save className="size-4" />
              Save branding
            </Button>
          </div>
        </FieldGroup>
      </fieldset>
    </form>
  );
}
