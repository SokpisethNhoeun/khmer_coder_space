/**
 * suggest_replies (customer read tool) + the shared quick-reply validator (§6 Shared UI contract, §8 step 8).
 * Allowed actions: buy:<productId> (active package of this store), menu:(orders|account|games|pay|refund|help), ask:<text 1..80>.
 * Staff actors (ADMIN / RESELLER) may only get ask: chips.
 */
import { z } from "zod";
import type { QuickReply, ToolCtx } from "../types";
import { cachedProductIds } from "../cache";
import { defineTool } from "./registry";

export const MAX_QUICK_REPLIES = 3;
const MAX_LABEL = 40;
const MAX_ASK = 80;
const MENU_TARGETS = new Set(["orders", "account", "games", "pay", "refund", "help"]);
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/;
const PRODUCT_ID = /^[A-Za-z0-9_-]{1,64}$/;

type ParsedAction = { kind: "buy"; productId: string; action: string } | { kind: "menu" | "ask"; action: string };

function parseAction(raw: string): ParsedAction | null {
  const action = raw.trim();
  if (CONTROL_CHARS.test(action)) return null;
  const idx = action.indexOf(":");
  if (idx <= 0) return null;
  const prefix = action.slice(0, idx);
  const rest = action.slice(idx + 1).trim();
  if (prefix === "buy") {
    if (!PRODUCT_ID.test(rest)) return null;
    return { kind: "buy", productId: rest, action: `buy:${rest}` };
  }
  if (prefix === "menu") {
    if (!MENU_TARGETS.has(rest)) return null;
    return { kind: "menu", action: `menu:${rest}` };
  }
  if (prefix === "ask") {
    const text = rest.replace(/\s+/g, " ");
    if (text.length < 1 || text.length > MAX_ASK) return null;
    return { kind: "ask", action: `ask:${text}` };
  }
  return null;
}

function cleanLabel(raw: string): string | null {
  if (CONTROL_CHARS.test(raw)) return null;
  const label = raw.trim().replace(/\s+/g, " ");
  if (label.length < 1 || label.length > MAX_LABEL) return null;
  return label;
}

/** Keep only valid, de-duplicated quick replies (max 3) for this actor and store. Invalid entries are dropped. */
export async function validateQuickReplies(replies: QuickReply[], ctx: ToolCtx): Promise<QuickReply[]> {
  const staff = ctx.actorType !== "CUSTOMER";
  const out: QuickReply[] = [];
  const seenActions = new Set<string>();
  const seenLabels = new Set<string>();
  let productIds: Set<string> | null = null;

  for (const r of replies) {
    if (out.length >= MAX_QUICK_REPLIES) break;
    if (!r || typeof r.label !== "string" || typeof r.action !== "string") continue;
    const label = cleanLabel(r.label);
    const parsed = parseAction(r.action);
    if (!label || !parsed) continue;
    if (staff && parsed.kind !== "ask") continue;
    if (seenActions.has(parsed.action) || seenLabels.has(label.toLowerCase())) continue;
    if (parsed.kind === "buy") {
      if (!productIds) {
        try {
          productIds = await cachedProductIds(ctx.storeId);
        } catch {
          productIds = new Set<string>();
        }
      }
      if (!productIds.has(parsed.productId)) continue;
    }
    seenActions.add(parsed.action);
    seenLabels.add(label.toLowerCase());
    out.push({ label, action: parsed.action });
  }
  return out;
}

const SuggestInput = z.object({
  replies: z
    .array(
      z.object({
        label: z.string().min(1).max(100).describe("Short button text, max 40 characters, in the user's language"),
        action: z
          .string()
          .min(1)
          .max(200)
          .describe("buy:<productId> | menu:orders|account|games|pay|refund|help | ask:<message to send, max 80 chars>"),
      }),
    )
    .min(1)
    .max(3),
});

export const suggestRepliesTool = defineTool({
  name: "suggest_replies",
  kind: "read",
  description:
    "Show up to 3 quick-reply buttons under your answer. Actions: buy:<productId> (a package id from list_packages), " +
    "menu:orders|account|games|pay|refund|help, or ask:<text> (sent as the user's next message). Invalid buttons are dropped.",
  input: SuggestInput,
  async run(args, ctx, turn) {
    const valid = await validateQuickReplies(args.replies, ctx);
    let accepted = 0;
    for (const r of valid) {
      if (turn.quickReplies.length >= MAX_QUICK_REPLIES) break;
      if (turn.quickReplies.some((q) => q.action === r.action)) continue;
      turn.quickReplies.push(r);
      accepted += 1;
    }
    return { ok: true, accepted };
  },
});
