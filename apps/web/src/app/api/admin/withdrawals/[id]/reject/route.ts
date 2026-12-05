import { Id, RejectInput, rejectWithdrawal } from "@shop/core";
import { handle, json, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** POST /api/admin/withdrawals/[id]/reject { note } — PENDING → REJECTED + reversal (DEPOSIT → store ACTIVE again). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const id = Id.parse((await params).id);
  const { note } = await parseJson(req, RejectInput);
  await rejectWithdrawal(id, note);
  return json({ ok: true });
});
