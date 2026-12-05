import { BrandingInput, updateBranding } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireWritableReseller } from "../_lib/guard";

/** PATCH /api/reseller/branding — name, logo URL, primary color, welcome text (subdomain is fixed). */
export const PATCH = handle(async (req) => {
  const { storeId } = await requireWritableReseller();
  const body = await parseJson(req, BrandingInput);
  return json(await updateBranding(storeId, body));
});
