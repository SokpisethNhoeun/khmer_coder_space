import { decideAction, type AiActor } from '@shop/ai';
import { ActionDecisionInput, Id } from '@shop/core/client';
import { handle, json, parseJson, rateLimit } from '@/lib/api';
import { requireAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** POST /api/admin/ai/actions/[id] { decision } → { ok, message, attachments? }. 20/min/actor (§9). */
export const POST = handle<{ id: string }>(async (req, { params }) => {
  const { userId } = await requireAdmin();
  rateLimit(`ai-action:ADMIN:${userId}`, 20, 60_000);
  const actionId = Id.parse((await params).id);
  const { decision } = await parseJson(req, ActionDecisionInput);
  const actor: AiActor = { type: 'ADMIN', userId };
  return json(await decideAction({ actor, actionId, decision }));
});
