"use client";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export const GAME_SEARCH_MAX = 60;

/** Search box with a lucide Search icon (matches name + aliases). */
export function GameSearchInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div role="search" className="relative w-full max-w-md">
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, GAME_SEARCH_MAX))}
        placeholder="Search games (ml, ff, pubg)"
        aria-label="Search games"
        className="pl-8"
        maxLength={GAME_SEARCH_MAX}
      />
    </div>
  );
}
