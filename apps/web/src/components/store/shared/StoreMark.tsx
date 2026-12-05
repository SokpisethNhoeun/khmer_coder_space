"use client";
import { useState } from "react";
import { initials } from "@/lib/client/format";
import { cn } from "@/lib/utils";

/** Store logo (contain) or, when missing/broken, an initials mark in --brand. */
export function StoreMark({ name, logoUrl, className }: { name: string; logoUrl: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (logoUrl && !failed) {
    return (
      <img
        src={logoUrl}
        alt={name}
        width={32}
        height={32}
        decoding="async"
        className={cn("size-8 shrink-0 rounded-lg border object-contain", className)}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white", className)}
      style={{ backgroundColor: "var(--brand)" }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
