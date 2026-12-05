import { chat } from '@shop/ai';
import { ChatInput } from '@shop/core/client';
import { handle, json, parseJson } from '@/lib/api';
import { requireAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** POST /api/admin/ai/chat { message } → { reply, pendingActions, quickReplies }. Rate limit lives in the harness (§8 step 3). */
export const POST = handle(async (req) => {
  const { userId } = await requireAdmin();
  const { message } = await parseJson(req, ChatInput);
  const r = await chat({ actor: { type: 'ADMIN', userId }, message });
  return json({ reply: r.reply, pendingActions: r.pendingActions, quickReplies: r.quickReplies });
});
