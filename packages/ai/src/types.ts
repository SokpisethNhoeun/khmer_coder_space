/**
 * Shared types for the AI harness (§8). The public F.7 types live here and are re-exported from index.ts.
 */
import type { z } from "zod";

// ───────────────────────── Public API types (Part F.7) ─────────────────────────

export type AiActor =
  | { type: "CUSTOMER"; customerId: string; storeId: string }
  | { type: "ADMIN"; userId: string }
  | { type: "RESELLER"; userId: string; storeId: string };

export type QuickReply = { label: string; action: string };

export type ChatResult = {
  reply: string;
  pendingActions: { id: string; summary: string }[];
  quickReplies: QuickReply[];
  flagged: boolean;
  source: "fastpath" | "model" | "fallback";
};

export type DecideResult = {
  ok: boolean;
  message: string;
  /** create_order approval returns all of these so the chat card can show the QR + live payment status. */
  attachments?: {
    qrDataUrl?: string;
    payUrl?: string;
    orderCode?: string;
    paymentId?: string;
    expiresAt?: string; // ISO
    amount?: string; // money string "4.40"
  };
};

// ───────────────────────── Internal harness types ─────────────────────────

export type ActorType = AiActor["type"];
export type Lang = "en" | "km";
export type ChatSource = ChatResult["source"];

/**
 * Scope for every tool call — built ONLY from the session actor (never from the model or the message).
 * storeId: CUSTOMER/RESELLER → actor.storeId; ADMIN → the main store id.
 * actorId: customerId (CUSTOMER) or userId (staff).
 */
export type ToolCtx = {
  actor: AiActor;
  actorType: ActorType;
  actorId: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
  isMainStore: boolean;
  lang: Lang;
};

/** One tool call as recorded in AiLog.toolCalls (args validated; result trimmed). */
export type ToolCallLog = {
  name: string;
  kind: ToolKind;
  args: unknown;
  ok: boolean;
  error?: string;
};

/** Mutable per-turn state shared by the tools of one chat turn. */
export type TurnState = {
  pendingActions: { id: string; summary: string }[];
  quickReplies: QuickReply[];
  toolCalls: ToolCallLog[];
};

export function newTurn(): TurnState {
  return { pendingActions: [], quickReplies: [], toolCalls: [] };
}

export type ToolKind = "read" | "write" | "notify";

/** What a write tool returns when it is executed after approval (decideAction). */
export type ExecResult = { message: string; attachments?: DecideResult["attachments"] };

/** Read / notify tools run immediately when the model calls them. Return JSON-safe data (money as strings). */
export type ReadToolDef<S extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  input: S;
  kind: "read" | "notify";
  run(args: z.infer<S>, ctx: ToolCtx, turn: TurnState): Promise<unknown>;
};

/**
 * Write tools never run during the chat turn: the model call only validates args, calls `summarize`
 * (which may throw AppError for invalid proposals, e.g. price out of range) and creates a PendingAction (5 min).
 * `run` executes the action once, from decideAction, after the args were re-validated with the same `input` schema.
 */
export type WriteToolDef<S extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  input: S;
  kind: "write";
  summarize(args: z.infer<S>, ctx: ToolCtx): Promise<string>;
  run(args: z.infer<S>, ctx: ToolCtx): Promise<ExecResult>;
};

export type ToolDef<S extends z.ZodType = z.ZodType> = ReadToolDef<S> | WriteToolDef<S>;

/** Type-erased tool definition stored in the per-role lists. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyToolDef = ReadToolDef<any> | WriteToolDef<any>;

/** Stored conversation message (AiConversation.messages, last 20). */
export type StoredMessage = { role: "user" | "assistant"; content: string };
