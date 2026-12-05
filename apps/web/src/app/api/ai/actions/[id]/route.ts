/** POST /api/ai/actions/[id] — approve/reject a PendingAction created by the AI (§6, §8). */
import { z } from "zod";
import { decideAction } from "@shop/ai";
import { ActionDecisionInput, type AiDecisionResponse } from "@shop/core/client";
import { handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

const ActionId = z.string().trim().min(1).max(64);

export const POST = handle<{ id: string }>(async (req, { params }) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  rateLimit(`ai-action:customer:${s.customerId}`, 20, 60_000);
  const { id: rawId } = await params;
  const actionId = ActionId.parse(rawId);
  const { decision } = await parseJson(req, ActionDecisionInput);
  // Actor ids come from the session only; the harness re-validates ownership from the DB row.
  const r = await decideAction({
    actor: { type: "CUSTOMER", customerId: s.customerId, storeId: s.storeId },
    actionId,
    decision,
  });
  const body: AiDecisionResponse = { ok: r.ok, message: r.message };
  if (r.attachments !== undefined) body.attachments = r.attachments;
  return json<AiDecisionResponse>(body);
});
