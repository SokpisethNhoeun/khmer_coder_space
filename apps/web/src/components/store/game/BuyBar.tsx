"use client";
import { money } from "@/lib/client/format";
import { BuyButton } from "./BuyButton";
import type { GamePackage } from "./buy-form";

type BuyBarProps = { selected: GamePackage | null; loading: boolean };

/** Mobile sticky bottom bar: selected package + price + Buy button. Hidden from md up. */
export function BuyBar({ selected, loading }: BuyBarProps) {
  return (
    <div className="bg-background fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 md:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-muted-foreground truncate text-sm">{selected ? selected.name : "Select a package"}</span>
          {selected ? <span className="text-base font-semibold">{money(selected.price)}</span> : null}
        </div>
        <BuyButton disabled={!selected} loading={loading} />
      </div>
    </div>
  );
}
