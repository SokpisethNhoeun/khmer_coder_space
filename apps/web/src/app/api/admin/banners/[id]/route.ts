import { BannerUpdateInput, deleteBanner, getMainStore, Id, updateBanner } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: update a main-store banner (NOT_FOUND if it belongs to another store). */
export const PATCH = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const body = await parseJson(req, BannerUpdateInput);
  const store = await getMainStore();
  return json(await updateBanner(store.id, id, body));
});

/** Admin: delete a main-store banner. */
export const DELETE = handle<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const store = await getMainStore();
  await deleteBanner(store.id, id);
  return json({ ok: true });
});
