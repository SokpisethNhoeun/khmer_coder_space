import { adminUpdateProduct, Id, ProductUpdateInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: update only the fields sent (deactivate = { active: false }; no delete endpoint). */
export const PATCH = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const body = await parseJson(req, ProductUpdateInput);
  return json(await adminUpdateProduct(id, body));
});
