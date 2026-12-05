"use client";
import Link from "next/link";
import type { CatalogGame } from "@shop/core/client";
import { GameImage } from "@/components/store/shared/GameImage";
import { useStorePath } from "@/lib/client/store-path";

/** Square image + name + tagline; links to the game page (base-aware). */
export function GameTile({ game }: { game: CatalogGame }) {
  const href = useStorePath();
  return (
    <Link href={href(`/game/${game.slug}`)} className="group block min-w-0 space-y-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <GameImage src={game.imageUrl} name={game.name} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold group-hover:text-(--brand-text)">{game.name}</p>
        {game.tagline ? <p className="text-muted-foreground line-clamp-2 text-xs">{game.tagline}</p> : null}
      </div>
    </Link>
  );
}
