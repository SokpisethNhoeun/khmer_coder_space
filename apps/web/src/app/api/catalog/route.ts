import { z } from "zod";
import { GAME_CATEGORIES, getCatalog } from "@shop/core";
import { clientIp, handle, json, parseQuery, rateLimit } from "@/lib/api";
import { requireStore } from "@/lib/session";

const CatalogQuery = z.object({
  category: z.enum(GAME_CATEGORIES).optional(),
  popular: z.enum(["1", "true"]).optional(),
  q: z.string().trim().max(60).optional(),
});

/** GET /api/catalog?category=&popular=&q= → { games: CatalogGame[] } (customer prices only, never base prices). */
export const GET = handle(async (req) => {
  rateLimit(`catalog:${clientIp(req)}`, 120, 60_000);
  const store = await requireStore();
  const { category, popular, q } = parseQuery(req, CatalogQuery);
  const games = await getCatalog(store.id, {
    category,
    popularOnly: popular !== undefined,
    search: q ? q : undefined,
  });
  return json({ games });
});
