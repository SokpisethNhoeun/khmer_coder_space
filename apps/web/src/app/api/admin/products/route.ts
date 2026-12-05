import { adminCreateProduct, ProductInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: create a product (package) for a game. */
export const POST = handle(async (req) => {
  await requireAdmin();
  const body = await parseJson(req, ProductInput);
  return json(await adminCreateProduct(body), 201);
});
