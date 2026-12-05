"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fetcher } from "@/lib/client/fetcher";

export type NotifySettingProps = { initial: boolean; readOnly: boolean };

/** "Email me on every sale" → PATCH /api/reseller/settings (optimistic, reverted on error). */
export function NotifySetting({ initial, readOnly }: NotifySettingProps) {
  const [on, setOn] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function toggle(next: boolean) {
    const previous = on;
    setOn(next);
    setSaving(true);
    try {
      const res = await fetcher<{ notifyEachSale: boolean }>("/api/reseller/settings", {
        method: "PATCH",
        body: { notifyEachSale: next },
      });
      setOn(res.notifyEachSale);
      sileo.success({ title: res.notifyEachSale ? "Sale emails turned on" : "Sale emails turned off" });
    } catch {
      setOn(previous); // fetcher already showed the error toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-1">
        <Label htmlFor="notify-each-sale">Email me on every sale</Label>
        <p className="text-muted-foreground text-sm">Get an email each time an order in your store is delivered.</p>
      </div>
      <Switch
        id="notify-each-sale"
        checked={on}
        disabled={readOnly || saving}
        onCheckedChange={(checked) => void toggle(checked)}
      />
    </div>
  );
}
