import { Check, X } from "lucide-react";
import type { AccountView } from "@shop/core/client";

function Row({ label, on, onText, offText }: { label: string; on: boolean; onText: string; offText: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <span className={on ? "inline-flex items-center gap-1" : "inline-flex items-center gap-1 text-muted-foreground"}>
        {on ? <Check className="size-4" /> : <X className="size-4" />}
        {on ? onText : offText}
      </span>
    </div>
  );
}

/** Password yes/no and Google linked yes/no. */
export function SignInMethods({ account }: { account: Pick<AccountView, "hasPassword" | "hasGoogle"> }) {
  return (
    <div className="space-y-2">
      <Row label="Password" on={account.hasPassword} onText="Set" offText="Not set" />
      <Row label="Google" on={account.hasGoogle} onText="Linked" offText="Not linked" />
    </div>
  );
}
