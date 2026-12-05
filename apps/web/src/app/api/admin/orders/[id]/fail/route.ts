import { Id, markFailed, MarkFailedInput } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** POST /api/admin/orders/[id]/fail { reason } — → FAILED with a reason (no profit). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const { reason } = await parseJson(req, MarkFailedInput);
  await markFailed(id, reason);
  return json({ ok: true });
});
