import { adminGetGame, adminUpdateGame, GameUpdateInput, Id } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: one game with products. */
export const GET = handle<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  return json(await adminGetGame(id));
});

/** Admin: update only the fields sent (deactivate = { active: false }; no delete endpoint). */
export const PATCH = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const body = await parseJson(req, GameUpdateInput);
  return json(await adminUpdateGame(id, body));
});
