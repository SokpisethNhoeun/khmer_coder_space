import type { ReactNode } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';

type Props = {
  label: string;
  htmlFor?: string;
  error?: string;
  description?: ReactNode;
  children: ReactNode;
};

/** Label + control + description + error message, for react-hook-form staff forms. */
export function FormField({ label, htmlFor, error, description, children }: Props) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      {children}
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

export default FormField;
