"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";

/** Copies `value` to the clipboard and confirms with a toast. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      sileo.success({ title: "Copied" });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      sileo.error({ title: "Could not copy" });
    }
  }

  return (
    <Button type="button" variant="ghost" size="icon-sm" aria-label={label} title={label} onClick={onCopy}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </Button>
  );
}
