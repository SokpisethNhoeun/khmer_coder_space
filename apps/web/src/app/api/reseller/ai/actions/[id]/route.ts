import { ActionDecisionInput, Id, type AiDecisionResponse } from "@shop/core";
import { decideAction } from "@shop/ai";
import { handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** POST /api/reseller/ai/actions/[id] { decision } — approve/reject a reseller PendingAction. AI never moves money. */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  const { userId, storeId } = await requireReseller();
  rateLimit(`ai-action:RESELLER:${userId}`, 20, 60_000);
  const id = Id.parse((await params).id);
  const { decision } = await parseJson(req, ActionDecisionInput);
  const r = await decideAction({ actor: { type: "RESELLER", userId, storeId }, actionId: id, decision });
  const res: AiDecisionResponse = { ok: r.ok, message: r.message, ...(r.attachments ? { attachments: r.attachments } : {}) };
  return json(res);
});
