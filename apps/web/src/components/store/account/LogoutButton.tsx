"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiPost } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";

type Props = {
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  className?: string;
};

/** Ends the customer session of this store, then goes to the store home. */
export function LogoutButton({ variant = "outline", className }: Props) {
  const router = useRouter();
  const href = useStorePath();
  const [busy, setBusy] = useState(false);

  async function onLogout() {
    setBusy(true);
    try {
      await apiPost("/api/customer/logout");
      router.replace(href("/"));
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant={variant} className={className} disabled={busy} onClick={onLogout}>
      <LogOut className="size-4" />
      Log out
    </Button>
  );
}
