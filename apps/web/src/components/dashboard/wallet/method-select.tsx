"use client";

import type { ComponentProps } from "react";
import { WITHDRAWAL_METHODS } from "@shop/core/client";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

/** Payout method picker (ABA / ACLEDA / Wing / KHQR). Spread `form.register("method")` into it. */
export function MethodSelect(props: Omit<ComponentProps<typeof NativeSelect>, "children">) {
  return (
    <NativeSelect className="w-full" {...props}>
      {WITHDRAWAL_METHODS.map((m) => (
        <NativeSelectOption key={m} value={m}>
          {m}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
