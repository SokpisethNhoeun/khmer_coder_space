"use client";

import { CopyButton } from "./CopyButton";

/** Voucher / delivery code in monospace with a copy button. */
export function DeliveryCode({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{code}</code>
      <CopyButton value={code} label="Copy code" />
    </span>
  );
}
