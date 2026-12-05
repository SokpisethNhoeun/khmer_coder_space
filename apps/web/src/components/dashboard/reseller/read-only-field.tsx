import type { ReactNode } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Value shown but never sent (e.g. email comes from the session/cookie on the server). `error` renders under the input. */
export function ReadOnlyField({
  id,
  label,
  value,
  description,
  error,
}: {
  id: string;
  label: string;
  value: string;
  description?: ReactNode;
  error?: ReactNode;
}) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} readOnly disabled aria-invalid={!!error} className="bg-muted/50" />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {error ? (
        <div role="alert" data-slot="field-error" className="text-sm font-normal text-destructive">
          {error}
        </div>
      ) : null}
    </Field>
  );
}
