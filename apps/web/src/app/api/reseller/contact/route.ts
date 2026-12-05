import { ContactInput, updateStoreContact } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireWritableReseller } from "../_lib/guard";

/** PATCH /api/reseller/contact — footer Telegram/WhatsApp + phone of the own store ("" clears). */
export const PATCH = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, ContactInput);
  return json(await updateStoreContact(storeId, body));
});
