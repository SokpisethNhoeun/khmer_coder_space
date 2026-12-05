"use client";

import type { ComponentProps, ReactNode } from "react";
import type { FieldError as RhfFieldError, UseFormRegisterReturn } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Labeled react-hook-form input with its zod error. */
export function TextField({
  id,
  label,
  registration,
  error,
  description,
  ...inputProps
}: {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: RhfFieldError;
  description?: ReactNode;
} & Omit<ComponentProps<typeof Input>, "id" | keyof UseFormRegisterReturn>) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={!!error} {...inputProps} {...registration} />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError errors={[error]} />
    </Field>
  );
}
