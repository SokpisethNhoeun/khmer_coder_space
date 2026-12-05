import type { CatalogGame } from "@shop/core/client";

/** Lower-cased, trimmed search term ("" = no filter). */
export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase();
}

/** Case-insensitive substring match on the game name and its aliases. Empty query matches everything. */
export function matchesGame(game: CatalogGame, q: string): boolean {
  const term = normalizeQuery(q);
  if (!term) return true;
  if (game.name.toLowerCase().includes(term)) return true;
  return game.aliases.some((alias) => alias.toLowerCase().includes(term));
}

export function searchGames(games: CatalogGame[], q: string): CatalogGame[] {
  const term = normalizeQuery(q);
  if (!term) return games;
  return games.filter((game) => matchesGame(game, term));
}
