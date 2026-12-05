"use client";
import type { UseFormRegister } from "react-hook-form";
import { Gift } from "lucide-react";
import { UID_SERVERS, type FieldSpec } from "@shop/core/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { FieldErrors, PlayerFormValues } from "./buy-form";

type InputFieldsProps = {
  fields: FieldSpec[];
  register: UseFormRegister<PlayerFormValues>;
  errors: FieldErrors;
  disabled?: boolean;
};

/** "Player details" section rendered from the game's input preset. */
export function InputFields({ fields, register, errors, disabled }: InputFieldsProps) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="player-details-title">
      <h2 id="player-details-title" className="text-lg font-semibold">
        Player details
      </h2>
      {fields.length === 0 ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Gift className="size-4" aria-hidden />
          Delivered as a gift card code
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => {
            const id = `field-${f.key}`;
            const error = errors[f.key];
            const errorId = `${id}-error`;
            return (
              <div key={f.key} className="flex flex-col gap-2">
                <Label htmlFor={id}>{f.label}</Label>
                {f.type === "select" ? (
                  <NativeSelect
                    id={id}
                    className="w-full"
                    disabled={disabled}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    {...register(f.key)}
                  >
                    <NativeSelectOption value="">Choose {f.label.toLowerCase()}</NativeSelectOption>
                    {(f.options ?? [...UID_SERVERS]).map((o) => (
                      <NativeSelectOption key={o} value={o}>
                        {o}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                ) : (
                  <Input
                    id={id}
                    placeholder={f.placeholder}
                    autoComplete="off"
                    disabled={disabled}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    {...register(f.key)}
                  />
                )}
                {error ? (
                  <p id={errorId} className="text-destructive text-sm">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
