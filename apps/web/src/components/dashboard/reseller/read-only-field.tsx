import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Value shown but never sent (name/email come from the session/cookie on the server). */
export function ReadOnlyField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} readOnly disabled className="bg-muted/50" />
    </Field>
  );
}
