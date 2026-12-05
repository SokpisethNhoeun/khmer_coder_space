import { BannerUpdateInput, Id, deleteBanner, updateBanner } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireWritableReseller } from "../../_lib/guard";

type Params = { id: string };

/** PATCH /api/reseller/banners/[id] — edit an own banner (NOT_FOUND when it belongs to another store). */
export const PATCH = handle<Params>(async (req, { params }) => {
  const { storeId } = await requireWritableReseller();
  const id = Id.parse((await params).id);
  const body = await parseJson(req, BannerUpdateInput);
  return json(await updateBanner(storeId, id, body));
});

/** DELETE /api/reseller/banners/[id] — remove an own banner. */
export const DELETE = handle<Params>(async (_req, { params }) => {
  const { storeId } = await requireWritableReseller();
  const id = Id.parse((await params).id);
  await deleteBanner(storeId, id);
  return json({ ok: true });
});
