"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { BannerView, CatalogGame } from "@shop/core/client";
import { buttonVariants } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import { CatalogEmpty } from "./CatalogEmpty";
import { CatalogHero, type CatalogStoreInfo } from "./CatalogHero";
import { CategoryChips } from "./CategoryChips";
import { defaultFilter, filterGames, type CatalogFilter } from "./filters";
import { GameGrid } from "./GameGrid";

type CatalogViewProps = { games: CatalogGame[]; banners: BannerView[]; store: CatalogStoreInfo };

/** Catalog home: banner slider (or brand fallback), welcome line, category chips, game grid. */
export function CatalogView({ games, banners, store }: CatalogViewProps) {
  const href = useStorePath();
  const [filter, setFilter] = useState<CatalogFilter | null>(() => defaultFilter(games));
  const visible = useMemo(() => filterGames(games, filter), [games, filter]);
  const showWelcome = Boolean(store.welcomeText) && (banners.length > 0 || store.isMain);

  return (
    <div className="space-y-6">
      <CatalogHero banners={banners} store={store} />
      {showWelcome ? <p className="text-muted-foreground text-sm">{store.welcomeText}</p> : null}
      <section className="space-y-4" aria-labelledby="catalog-categories">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="catalog-categories" className="text-lg font-semibold">
            Game categories
          </h2>
          <CategoryChips value={filter} onChange={setFilter} />
        </div>
        <GameGrid
          games={visible}
          empty={
            <CatalogEmpty
              message={games.length === 0 ? "No games are available yet." : "No games in this category yet."}
              action={
                <Link href={href("/games")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Browse all games
                </Link>
              }
            />
          }
        />
      </section>
    </div>
  );
}
