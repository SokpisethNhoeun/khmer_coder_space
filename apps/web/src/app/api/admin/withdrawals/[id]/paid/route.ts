import { AdminNoteInput, Id, markWithdrawalPaid } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** POST /api/admin/withdrawals/[id]/paid { note? } — PENDING → PAID (DEPOSIT source closes the store). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const { note } = await parseJson(req, AdminNoteInput);
  await markWithdrawalPaid(id, note || undefined);
  return json({ ok: true });
});
