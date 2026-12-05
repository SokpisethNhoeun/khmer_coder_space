import { handle, json } from "@/lib/api";
import { requireStore } from "@/lib/session";

/** GET /api/store → { store: StorePublic } of the current host (no secrets). */
export const GET = handle(async () => {
  const store = await requireStore();
  return json({ store });
});
