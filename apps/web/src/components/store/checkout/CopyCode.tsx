"use client";
import { Copy } from "lucide-react";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";

/** Monospace code (voucher / delivery code) with a Copy button. */
export function CopyCode({ code, label = "Code" }: { code: string; label?: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      sileo.success({ title: "Copied" });
    } catch {
      sileo.error({ title: "Could not copy. Select the code and copy it manually." });
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
        <code className="flex-1 font-mono text-sm break-all select-all">{code}</code>
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          <Copy aria-hidden />
          Copy
        </Button>
      </div>
    </div>
  );
}
