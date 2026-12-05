import { Id, setStoreStatus, StoreStatusInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** PATCH /api/admin/resellers/[storeId] { status } — Suspend / Activate (ACTIVE ↔ SUSPENDED only). */
export const PATCH = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const storeId = Id.parse((await params).id);
  const { status } = await parseJson(req, StoreStatusInput);
  await setStoreStatus(storeId, status);
  return json({ ok: true });
});
