/** @shop/ai — public API (§8). Safe, provider-agnostic AI harness. Bodies live in harness.ts / approval.ts. */
import type { AiActor, ChatResult, DecideResult } from "./types";
import { runChat } from "./harness";
import { runDecideAction } from "./approval";

export type { AiActor, QuickReply, ChatResult, DecideResult } from "./types";

/** One chat turn: sanitize → rate limit → fast path → model (tools) → log. Never throws for provider errors. */
export async function chat(input: { actor: AiActor; message: string }): Promise<ChatResult> {
  return runChat(input);
}

/** Approve/reject a PendingAction created by a write tool. Re-validates everything from the DB row. */
export async function decideAction(input: { actor: AiActor; actionId: string; decision: "approve" | "reject" }): Promise<DecideResult> {
  return runDecideAction(input);
}
