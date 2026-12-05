import { ChatInput, type AiChatResponse } from "@shop/core";
import { chat } from "@shop/ai";
import { handle, json, parseJson } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** POST /api/reseller/ai/chat { message } — reseller AI turn. Rate limit lives in the harness (§8 step 3). */
export const POST = handle(async (req) => {
  const { userId, storeId } = await requireReseller();
  const { message } = await parseJson(req, ChatInput);
  const r = await chat({ actor: { type: "RESELLER", userId, storeId }, message });
  const res: AiChatResponse = { reply: r.reply, pendingActions: r.pendingActions, quickReplies: r.quickReplies };
  return json(res);
});
