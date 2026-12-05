/** POST /api/ai/chat — one customer chat turn (§6, §8). Rate limiting lives in the @shop/ai harness. */
import { chat } from "@shop/ai";
import { ChatInput, type AiChatResponse } from "@shop/core/client";
import { handle, json, parseJson } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

export const POST = handle(async (req) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  const { message } = await parseJson(req, ChatInput);
  // Actor ids come from the session only — never from the request body.
  const r = await chat({ actor: { type: "CUSTOMER", customerId: s.customerId, storeId: s.storeId }, message });
  // Internal fields (flagged, source) are never exposed to the client.
  return json<AiChatResponse>({ reply: r.reply, pendingActions: r.pendingActions, quickReplies: r.quickReplies });
});
