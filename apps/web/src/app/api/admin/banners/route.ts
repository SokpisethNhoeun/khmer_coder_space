import { BannerInput, createBanner, getMainStore, listBanners } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: all main-store banners by sortOrder (plain array). */
export const GET = handle(async () => {
  await requireAdmin();
  const store = await getMainStore();
  return json(await listBanners(store.id));
});

/** Admin: add a main-store banner. Store id comes from the server, never the body. */
export const POST = handle(async (req) => {
  await requireAdmin();
  const body = await parseJson(req, BannerInput);
  const store = await getMainStore();
  return json(await createBanner(store.id, body), 201);
});
