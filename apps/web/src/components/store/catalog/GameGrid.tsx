"use client";
import type { ReactNode } from "react";
import type { CatalogGame } from "@shop/core/client";
import { GameTile } from "./GameTile";

/** 2 / 3 / 5 column grid of game tiles; renders `empty` when there are no games. */
export function GameGrid({ games, empty }: { games: CatalogGame[]; empty: ReactNode }) {
  if (games.length === 0) return <>{empty}</>;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {games.map((game) => (
        <GameTile key={game.id} game={game} />
      ))}
    </div>
  );
}
