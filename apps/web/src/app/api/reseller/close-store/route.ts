import { AppError, getStoreById, requestStoreClose, StoreCloseInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireWritableReseller } from "../_lib/guard";

/** POST /api/reseller/close-store — ACTIVE → CLOSING + DEPOSIT refund withdrawal. The owner must type the subdomain. */
export const POST = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, StoreCloseInput);
  const store = await getStoreById(storeId);
  if (body.confirmSlug !== store.slug.toLowerCase()) {
    throw new AppError("VALIDATION", "Type your subdomain to confirm", 400);
  }
  const w = await requestStoreClose(storeId, body);
  return json(w, 201);
});
