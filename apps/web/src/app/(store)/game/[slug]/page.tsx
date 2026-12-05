import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getCatalogGame, getSavedIds, type PlayerInput } from "@shop/core";
import { GameView } from "@/components/store/game/GameView";
import { getCustomerSession } from "@/lib/session";
import { getCurrentStore } from "@/lib/store";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ package?: string | string[] }>;
};

const ParamsSchema = z.object({ slug: z.string().trim().min(1).max(64) });
const SearchSchema = z.object({ package: z.string().trim().min(1).max(64).optional().catch(undefined) });

/** Cached per request: generateMetadata and the page share one catalog lookup. */
const loadGame = cache(async (rawSlug: string) => {
  const params = ParamsSchema.safeParse({ slug: rawSlug });
  if (!params.success) return null;
  const store = await getCurrentStore();
  if (!store) return null;
  const game = await getCatalogGame(store.id, params.data.slug);
  return game ? { store, game } : null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await loadGame(slug);
  return { title: loaded?.game.name ?? "Game not found" };
}

export default async function GamePage({ params, searchParams }: PageProps) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const loaded = await loadGame(slug);
  if (!loaded) notFound();
  const { store, game } = loaded;

  const session = await getCustomerSession(store);
  let savedIds: PlayerInput = {};
  if (session) {
    try {
      savedIds = (await getSavedIds(session.customerId))[game.slug] ?? {};
    } catch {
      savedIds = {};
    }
  }

  // Preselect only a package that belongs to this game (?package=<productId>); otherwise nothing is selected.
  const search = SearchSchema.parse({ package: typeof sp.package === "string" ? sp.package : undefined });
  const initialPackageId = game.packages.some((p) => p.id === search.package) ? (search.package ?? null) : null;

  return (
    <GameView
      game={{
        slug: game.slug,
        name: game.name,
        imageUrl: game.imageUrl,
        tagline: game.tagline,
        currencyName: game.currencyName,
        inputPreset: game.inputPreset,
        packages: game.packages.map((p) => ({ id: p.id, name: p.name, price: p.price })),
      }}
      loggedIn={session !== null}
      savedIds={savedIds}
      initialPackageId={initialPackageId}
    />
  );
}
