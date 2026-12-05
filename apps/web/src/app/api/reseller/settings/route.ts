import { NotifySettingInput, setNotifyEachSale } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireWritableReseller } from "../_lib/guard";

/** PATCH /api/reseller/settings — "Email me on every sale". */
export const PATCH = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, NotifySettingInput);
  await setNotifyEachSale(storeId, body.notifyEachSale);
  return json({ notifyEachSale: body.notifyEachSale });
});
