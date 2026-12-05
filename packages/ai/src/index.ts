/** @shop/ai — public API (§8). Safe, provider-agnostic AI harness. WP4 moves the bodies to harness.ts / approval.ts. */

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

/** One chat turn: sanitize → rate limit → fast path → model (tools) → log. Never throws for provider errors. */
export async function chat(input: { actor: AiActor; message: string }): Promise<ChatResult> {
  throw new Error("NOT_IMPLEMENTED");
}

/** Approve/reject a PendingAction created by a write tool. Re-validates everything from the DB row. */
export async function decideAction(input: { actor: AiActor; actionId: string; decision: "approve" | "reject" }): Promise<DecideResult> {
  throw new Error("NOT_IMPLEMENTED");
}
