"use client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CATALOG_FILTERS, type CatalogFilter } from "./filters";

type CategoryChipsProps = {
  value: CatalogFilter | null;
  onChange: (value: CatalogFilter | null) => void;
  /** When true, clicking the active chip clears the filter (shows every game). */
  allowClear?: boolean;
};

/** Popular · Mobile · PC · Vouchers — small outline buttons, the active one uses the store brand. */
export function CategoryChips({ value, onChange, allowClear = false }: CategoryChipsProps) {
  return (
    <div role="group" aria-label="Game categories" className="flex flex-wrap gap-2">
      {CATALOG_FILTERS.map((chip) => {
        const active = chip.value === value;
        return (
          <Button
            key={chip.value}
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={active}
            onClick={() => onChange(active ? (allowClear ? null : chip.value) : chip.value)}
            className={cn(active && "border-(--brand) bg-(--brand) text-white hover:bg-(--brand) hover:text-white")}
          >
            {chip.label}
          </Button>
        );
      })}
    </div>
  );
}
