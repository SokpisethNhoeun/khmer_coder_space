"use client";
import Link from "next/link";
import { Store } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import { cn } from "@/lib/utils";

/** Main store only (§4.13). Logged out → /login?next=/reseller/upgrade; logged in → /reseller/upgrade (main-host page, plain <a>). */
export function BecomeResellerCard({ loggedIn }: { loggedIn: boolean }) {
  const href = useStorePath();
  const btn = cn(buttonVariants({ size: "sm" }), "w-full");
  return (
    <div className="bg-background rounded-lg border p-3 group-data-[collapsible=icon]:hidden">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Store className="size-4" style={{ color: "var(--brand-text)" }} />
        Become a reseller
      </div>
      <p className="text-muted-foreground mt-1 text-xs">Open your own top-up store and earn on every sale.</p>
      <div className="mt-3">
        {loggedIn ? (
          <a href="/reseller/upgrade" className={btn}>
            Get started
          </a>
        ) : (
          <Link href={href("/login?next=/reseller/upgrade")} className={btn}>
            Get started
          </Link>
        )}
      </div>
    </div>
  );
}
