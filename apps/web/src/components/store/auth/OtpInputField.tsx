"use client";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

const SLOTS = [0, 1, 2, 3, 4, 5];

/** 6-digit numeric code input. `onComplete` fires when all 6 digits are entered. */
export function OtpInputField({
  id,
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <InputOTP
      id={id}
      maxLength={6}
      inputMode="numeric"
      pattern="^[0-9]*$"
      autoComplete="one-time-code"
      autoFocus
      value={value}
      onChange={(v) => onChange(v.replace(/\D/g, "").slice(0, 6))}
      onComplete={onComplete}
      disabled={disabled}
      containerClassName="justify-center"
    >
      <InputOTPGroup>
        {SLOTS.map((i) => (
          <InputOTPSlot key={i} index={i} className="size-10 text-base" aria-invalid={invalid || undefined} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
