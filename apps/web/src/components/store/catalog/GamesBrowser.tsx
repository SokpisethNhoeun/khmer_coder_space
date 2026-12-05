"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CatalogGame } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import { CatalogEmpty } from "./CatalogEmpty";
import { CategoryChips } from "./CategoryChips";
import { filterGames, type CatalogFilter } from "./filters";
import { GameGrid } from "./GameGrid";
import { GameSearchInput } from "./GameSearchInput";
import { searchGames } from "./search";

/** All games: live search (name + aliases, kept in the URL as ?q=) + optional category chip + grid. */
export function GamesBrowser({ games, initialQuery }: { games: CatalogGame[]; initialQuery: string }) {
  const router = useRouter();
  const href = useStorePath();
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<CatalogFilter | null>(null);
  const visible = useMemo(() => filterGames(searchGames(games, query), filter), [games, query, filter]);

  function updateQuery(next: string) {
    setQuery(next);
    const term = next.trim();
    router.replace(href(term ? `/games?q=${encodeURIComponent(term)}` : "/games"), { scroll: false });
  }

  function reset() {
    setFilter(null);
    updateQuery("");
  }

  const filtered = query.trim() !== "" || filter !== null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Games</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <GameSearchInput value={query} onChange={updateQuery} />
        <CategoryChips value={filter} onChange={setFilter} allowClear />
      </div>
      <GameGrid
        games={visible}
        empty={
          <CatalogEmpty
            message={filtered ? "No games match your search." : "No games are available yet."}
            action={
              filtered ? (
                <Button type="button" variant="outline" size="sm" onClick={reset}>
                  Clear search
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => router.refresh()}>
                  Refresh
                </Button>
              )
            }
          />
        }
      />
    </div>
  );
}
