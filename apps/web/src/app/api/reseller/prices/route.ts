import { SetPricesInput, getResellerPrices, setResellerPrices } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireReseller } from "@/lib/session";
import { requireWritableReseller } from "../_lib/guard";

/** GET /api/reseller/prices — every active product with base/min/max/profit for the own store. */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await getResellerPrices(storeId));
});

/** PUT /api/reseller/prices — bulk save; any row out of range → PRICE_OUT_OF_RANGE and nothing is saved. */
export const PUT = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, SetPricesInput);
  return json(await setResellerPrices(storeId, body.rows));
});
