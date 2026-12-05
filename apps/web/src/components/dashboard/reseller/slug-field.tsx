"use client";

import type { FieldError as RhfFieldError, UseFormRegisterReturn } from "react-hook-form";
import { CircleCheck, CircleX, Loader2 } from "lucide-react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SlugStatus } from "./use-slug-check";

/** Subdomain input with live availability + the store URL preview "<origin>/s/<slug>". Pair with useSlugCheck(). */
export function SlugField({
  id = "slug",
  origin,
  value,
  registration,
  error,
  status,
  reason,
}: {
  id?: string;
  origin: string;
  value: string;
  registration: UseFormRegisterReturn;
  error?: RhfFieldError;
  status: SlugStatus;
  reason: string | null;
}) {
  const slug = value.trim().toLowerCase();
  const invalid = !!error || status === "taken";
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>Subdomain</FieldLabel>
      <Input
        id={id}
        placeholder="my-shop"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={20}
        aria-invalid={invalid}
        {...registration}
      />
      <FieldDescription className="break-all">
        Your store URL: {origin}/s/{slug || "your-subdomain"}
      </FieldDescription>
      {status === "checking" ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Checking...
        </p>
      ) : null}
      {status === "available" && !error ? (
        <p className="flex items-center gap-1.5 text-sm text-emerald-600">
          <CircleCheck className="size-4" /> Available
        </p>
      ) : null}
      {(status === "taken" || status === "error") && !error ? (
        <p className="flex items-center gap-1.5 text-sm text-destructive">
          <CircleX className="size-4" /> {reason}
        </p>
      ) : null}
      <FieldError errors={[error]} />
    </Field>
  );
}
