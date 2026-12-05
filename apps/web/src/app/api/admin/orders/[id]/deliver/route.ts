import { z } from "zod";
import { Id, markDelivered } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** POST /api/admin/orders/[id]/deliver — PAID/PROCESSING → DELIVERED (profit credited once). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  await parseJson(req, z.object({}).passthrough());
  await markDelivered(id);
  return json({ ok: true });
});
