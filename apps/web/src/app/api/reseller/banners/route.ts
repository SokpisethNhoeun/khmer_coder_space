import { BannerInput, createBanner, listBanners } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireReseller } from "@/lib/session";
import { requireWritableReseller } from "../_lib/guard";

/** GET /api/reseller/banners — all own banners (active and inactive) by sortOrder. */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await listBanners(storeId));
});

/** POST /api/reseller/banners — add a banner to the own store. */
export const POST = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, BannerInput);
  return json(await createBanner(storeId, body), 201);
});
