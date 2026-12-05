"use client";
import { useRef, type KeyboardEvent } from "react";
import { money } from "@/lib/client/format";
import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { PackageIcon, packageAmount } from "./PackageIcon";
import type { GamePackage } from "./buy-form";

type PackageListProps = {
  packages: GamePackage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/** Selectable package cards with radio semantics (arrow keys move the selection). */
export function PackageList({ packages, selectedId, onSelect }: PackageListProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (delta === 0) return;
    e.preventDefault();
    const next = (index + delta + packages.length) % packages.length;
    onSelect(packages[next].id);
    refs.current[next]?.focus();
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="select-package-title">
      <h2 id="select-package-title" className="text-lg font-semibold">
        Select package
      </h2>
      {packages.length === 0 ? (
        <p className="text-muted-foreground text-sm">No packages available right now.</p>
      ) : (
        <div role="radiogroup" aria-labelledby="select-package-title" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {packages.map((p, i) => {
            const checked = p.id === selectedId;
            const focusable = checked || (selectedId === null && i === 0);
            const amount = packageAmount(p.name);
            return (
              <button
                key={p.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={focusable ? 0 : -1}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "bg-card relative flex items-center gap-3 rounded-xl border p-3 text-left shadow-xs transition-all outline-none",
                  "hover:-translate-y-0.5 hover:border-(--brand-text)/50 hover:shadow-md focus-visible:ring-3 focus-visible:ring-(--brand-text)/40",
                  checked && "border-(--brand-text) bg-(--brand)/5 ring-1 ring-(--brand-text)",
                )}
              >
                <PackageIcon name={p.name} active={checked} />
                <span className="flex min-w-0 flex-1 flex-col">
                  {amount ? (
                    <span className="truncate text-sm">
                      <span className="text-base font-semibold">{amount.amount}</span>{" "}
                      <span className="text-muted-foreground">{amount.unit}</span>
                    </span>
                  ) : (
                    <span className="truncate text-sm font-medium">{p.name}</span>
                  )}
                  <span className="text-sm font-semibold text-(--brand-text)">{money(p.price)}</span>
                </span>
                {checked ? <CircleCheck className="absolute top-2 right-2 size-4 text-(--brand-text)" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
