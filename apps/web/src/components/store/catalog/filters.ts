import type { CatalogGame, GameCategoryName } from "@shop/core/client";

export type CatalogFilter = "POPULAR" | GameCategoryName;

export const CATALOG_FILTERS: ReadonlyArray<{ value: CatalogFilter; label: string }> = [
  { value: "POPULAR", label: "Popular" },
  { value: "MOBILE", label: "Mobile" },
  { value: "PC", label: "PC" },
  { value: "VOUCHER", label: "Vouchers" },
];

export function matchesFilter(game: CatalogGame, filter: CatalogFilter): boolean {
  return filter === "POPULAR" ? game.popular : game.category === filter;
}

/** null = no chip selected = every game. */
export function filterGames(games: CatalogGame[], filter: CatalogFilter | null): CatalogGame[] {
  if (!filter) return games;
  return games.filter((game) => matchesFilter(game, filter));
}

/** Home default: Popular when any game is popular, else the first chip that has games, else Popular. */
export function defaultFilter(games: CatalogGame[]): CatalogFilter {
  const first = CATALOG_FILTERS.find((f) => games.some((game) => matchesFilter(game, f.value)));
  return first?.value ?? "POPULAR";
}
