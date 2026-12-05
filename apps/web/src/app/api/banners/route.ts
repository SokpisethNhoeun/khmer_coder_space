import { listBanners } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireStore } from "@/lib/session";

/** GET /api/banners → { banners: BannerView[] } — active banners of the current store, by sortOrder. */
export const GET = handle(async () => {
  const store = await requireStore();
  const banners = await listBanners(store.id, { activeOnly: true });
  return json({ banners });
});
