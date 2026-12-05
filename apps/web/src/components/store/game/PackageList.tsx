"use client";
import { useRef, type KeyboardEvent } from "react";
import { money } from "@/lib/client/format";
import { cn } from "@/lib/utils";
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
                  "bg-background flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors outline-none",
                  "hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-[var(--brand)]/40",
                  checked && "border-[var(--brand)] ring-1 ring-[var(--brand)]",
                )}
              >
                <span className="text-sm">{p.name}</span>
                <span className="text-sm font-semibold">{money(p.price)}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
