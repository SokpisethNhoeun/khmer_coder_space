"use client";
import { money } from "@/lib/client/format";
import { BuyButton } from "./BuyButton";
import { PackageIcon } from "./PackageIcon";
import type { GamePackage } from "./buy-form";

type BuySummaryProps = { selected: GamePackage | null; loading: boolean; loggedIn: boolean };

/** Desktop summary card under the form: selected package, price, Buy button. */
export function BuySummary({ selected, loading, loggedIn }: BuySummaryProps) {
  return (
    <div className="hidden flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs md:flex">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {selected ? <PackageIcon name={selected.name} active /> : null}
          <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-muted-foreground text-sm">Selected package</span>
            <span className="truncate text-sm font-medium">{selected ? selected.name : "Choose a package above"}</span>
          </div>
        </div>
        {selected ? <span className="text-xl font-semibold text-(--brand-text)">{money(selected.price)}</span> : null}
      </div>
      <BuyButton disabled={!selected} loading={loading} className="w-full" />
      {!loggedIn ? <p className="text-muted-foreground text-center text-sm">You will be asked to log in first.</p> : null}
    </div>
  );
}
