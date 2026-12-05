import { adminCreateGame, adminListGames, GameInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** Admin: all games (incl. inactive) with their products. */
export const GET = handle(async () => {
  await requireAdmin();
  return json(await adminListGames());
});

/** Admin: create a game (SLUG_TAKEN on duplicate slug). */
export const POST = handle(async (req) => {
  await requireAdmin();
  const body = await parseJson(req, GameInput);
  return json(await adminCreateGame(body), 201);
});
