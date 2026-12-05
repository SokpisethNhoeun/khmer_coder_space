import { z } from "zod";
import { Id, markRefunded } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** POST /api/admin/orders/[id]/refund — FAILED → REFUNDED (refund paid outside the app). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  await parseJson(req, z.object({}).passthrough());
  await markRefunded(id);
  return json({ ok: true });
});
