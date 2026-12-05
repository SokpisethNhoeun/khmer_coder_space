/**
 * assistant-ui LocalRuntime adapter for our AI chat endpoints (§6).
 * The server owns the conversation history, so only the last user message's text is sent.
 * The response becomes one text part + one complete `approval` tool-call part per pending action
 * + one `quick_replies` part (only when there are replies). Every tool-call part has `result` set,
 * so the thread never waits on "requires-action" and the composer stays usable.
 */
import type { ChatModelAdapter, ChatModelRunResult, ThreadMessage } from "@assistant-ui/react";
import type { AiChatResponse } from "@shop/core/client";
import { apiPost } from "@/lib/client/fetcher";
import {
  APPROVAL_TOOL,
  QUICK_REPLIES_TOOL,
  type ApprovalArgs,
  type QuickRepliesArgs,
} from "./types";

type AssistantContent = NonNullable<ChatModelRunResult["content"]>;
type AssistantPart = AssistantContent[number];

const ERROR_TEXT = "Sorry, I could not answer right now. Please try again.";

/** Text of the most recent user message (text parts joined), trimmed. */
function lastUserText(messages: readonly ThreadMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m && m.role === "user") {
      return m.content
        .map((p) => (p.type === "text" ? p.text : ""))
        .join("\n")
        .trim();
    }
  }
  return "";
}

function toContent(res: AiChatResponse): AssistantContent {
  const parts: AssistantPart[] = [];
  if (res.reply) parts.push({ type: "text", text: res.reply });

  for (const action of res.pendingActions) {
    const args = { actionId: action.id, summary: action.summary } satisfies ApprovalArgs;
    parts.push({
      type: "tool-call",
      toolCallId: `approval-${action.id}`,
      toolName: APPROVAL_TOOL,
      args,
      argsText: JSON.stringify(args),
      result: { status: "pending" },
    });
  }

  if (res.quickReplies.length > 0) {
    const args = {
      replies: res.quickReplies.map((r) => ({ label: r.label, action: r.action })),
    } satisfies QuickRepliesArgs;
    parts.push({
      type: "tool-call",
      toolCallId: `quick-replies-${Date.now().toString(36)}`,
      toolName: QUICK_REPLIES_TOOL,
      args,
      argsText: JSON.stringify(args),
      result: { status: "shown" },
    });
  }

  if (parts.length === 0) parts.push({ type: "text", text: ERROR_TEXT });
  return parts;
}

export function makeShopAdapter(endpoint: string): ChatModelAdapter {
  return {
    async run({ messages, abortSignal }): Promise<ChatModelRunResult> {
      const message = lastUserText(messages);
      if (!message) {
        return {
          content: [{ type: "text", text: "Please type a message." }],
          status: { type: "complete", reason: "stop" },
        };
      }
      try {
        // Not silent: fetcher shows the server's error as a sileo toast; the thread gets a short text.
        const res = await apiPost<AiChatResponse>(endpoint, { message }, { signal: abortSignal });
        return { content: toContent(res), status: { type: "complete", reason: "stop" } };
      } catch (e) {
        if (abortSignal.aborted) throw e;
        return {
          content: [{ type: "text", text: ERROR_TEXT }],
          status: { type: "complete", reason: "stop" },
        };
      }
    },
  };
}
