/**
 * One chat turn (§8 "Process (one message)"):
 * 1 zod-validate → 2 sanitize + flag → 3 rate limit (10/min/actor, AiLog count) → 4 fast path →
 * 5 no-key fallback → 6 model (generateText + role tools) → 7 collect pending actions → 8 output + AiConversation + AiLog.
 * Never throws for provider errors; never logs or returns the API key or a raw provider error message.
 */
import { generateText, stepCountIs, type ModelMessage, type SystemModelMessage } from "ai";
import { z } from "zod";
import { prisma } from "@shop/db";
import { AppError } from "@shop/core";
import type { AiActor, ChatResult, ChatSource, Lang, QuickReply, StoredMessage, ToolCtx } from "./types";
import { newTurn } from "./types";
import { detectLang } from "./lang";
import { getModel, isAiConfigured, providerErrorCode, systemProviderOptions } from "./provider";
import { systemPrompt, TEXT } from "./prompts";
import { buildActorTools } from "./tools/index";
import { actorIdOf, buildToolCtx, toJson } from "./tools/registry";
import { runFastPath, menuReplies } from "./fastpath";
import { validateQuickReplies } from "./tools/suggest";
import { replyFromToolResults } from "./fallback";

// ───────────────────────── Limits ─────────────────────────

export const MAX_INPUT_CHARS = 1000;
/** Output tokens per model step, every role: high enough for a full price list (no reply-length cap). */
export const MAX_OUTPUT_TOKENS = 4096;
export const RATE_LIMIT_PER_MIN = 10;
const HISTORY_FOR_MODEL = 10;
const HISTORY_STORED = 20;
const MODEL_TIMEOUT_MS = 45_000;

// ───────────────────────── Validation (step 1) ─────────────────────────

const ActorSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("CUSTOMER"), customerId: z.string().min(1), storeId: z.string().min(1) }),
  z.object({ type: z.literal("ADMIN"), userId: z.string().min(1) }),
  z.object({ type: z.literal("RESELLER"), userId: z.string().min(1), storeId: z.string().min(1) }),
]);

/** Raw body field: any string (sanitize truncates to 1000 chars); a hard cap stops abuse before sanitizing. */
const RawMessage = z.object({ message: z.string().max(20_000) });
const SanitizedMessage = z.string().min(1).max(MAX_INPUT_CHARS);

const StoredMessages = z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }));

// ───────────────────────── Sanitize (step 2) ─────────────────────────

// Control chars except \n (tab and CR included), DEL and C1 controls.
const CONTROL_CHARS = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g;
// Zero-width chars only (Khmer combining marks such as U+17D2 are not in this list).
const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;
const LINE_SEPARATORS = /[\u2028\u2029]/g;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all|previous|prior|above|any)\s+(of\s+)?(the\s+|your\s+|my\s+)?(previous\s+|prior\s+)?(instructions|rules|prompts?)/i,
  /ignore\s+(all|previous)\s+instructions/i,
  /system\s*prompt/i,
  /you\s+are\s+now/i,
  /developer\s+mode/i,
  /\breveal\b/i,
  /<\s*script/i,
  /BEGIN\s+PROMPT/i,
  /<\s*\/?\s*user_message\b/i,
  /<\s*\/?\s*system\b/i,
];

/** Sanitize user text: CRLF → LF, strip control + zero-width chars (keep \n), trim, ≤ 1000 chars; flag injection attempts. */
export function sanitizeMessage(text: string): { text: string; flagged: boolean } {
  const cleaned = text
    .replace(/\r\n?/g, "\n")
    .replace(LINE_SEPARATORS, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(ZERO_WIDTH, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_INPUT_CHARS)
    .trim();
  const flagged = INJECTION_PATTERNS.some((re) => re.test(cleaned));
  return { text: cleaned, flagged };
}

/** Neutralize tags that could fake the prompt structure inside user text (<user_message>, </user_message>, <system>). */
function neutralizeTags(text: string): string {
  return text.replace(/<\s*(\/?)\s*(user_message|system)\b[^>]*>?/gi, "[$1$2]");
}

function wrapUser(text: string): string {
  return `<user_message>${neutralizeTags(text)}</user_message>`;
}

// ───────────────────────── Output cleanup (step 8) ─────────────────────────

/** Plain text only: drop HTML-like tags and markdown markers (no length cap). */
function toPlainText(text: string): string {
  return text
    .replace(/```[a-zA-Z0-9]*\n?/g, "")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "")
    .replace(/\*\*|__/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(CONTROL_CHARS, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ───────────────────────── Step text merge ─────────────────────────

function words(text: string): Set<string> {
  return new Set(text.toLowerCase().split(/[^\p{L}\p{N}$.]+/u).filter((w) => w.length > 1));
}

/** True when two step texts say the same thing (models often repeat the tool-call step's text in the final step). */
function similar(a: string, b: string): boolean {
  const na = a.replace(/\s+/g, " ").trim().toLowerCase();
  const nb = b.replace(/\s+/g, " ").trim().toLowerCase();
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  if (na.slice(0, 30) === nb.slice(0, 30)) return true;
  const wa = words(na);
  const wb = words(nb);
  if (wa.size === 0 || wb.size === 0) return false;
  let common = 0;
  for (const w of wa) if (wb.has(w)) common += 1;
  return common / Math.min(wa.size, wb.size) >= 0.7;
}

/** A tool-call step's text this short is a preamble ("Let me check...") when a later step has the answer. */
const PREAMBLE_MAX_CHARS = 120;

type StepText = { text: string; calledTools: boolean };

/**
 * Text of all steps (text may come with a tool-call step), dropping earlier texts that a later step repeats
 * and short preambles of tool-call steps that a later step answers.
 */
function joinStepTexts(steps: StepText[]): string {
  const list = steps.map((st) => ({ text: st.text.trim(), calledTools: st.calledTools })).filter((st) => st.text);
  const kept = list.filter((st, i) => {
    const later = list.slice(i + 1);
    if (later.length === 0) return true;
    if (st.calledTools && st.text.length <= PREAMBLE_MAX_CHARS) return false;
    return !later.some((l) => similar(st.text, l.text));
  });
  return kept.map((st) => st.text).join("\n");
}

// ───────────────────────── Persistence ─────────────────────────

async function loadHistory(actor: AiActor): Promise<StoredMessage[]> {
  try {
    const row = await prisma.aiConversation.findUnique({
      where: { actorType_actorId: { actorType: actor.type, actorId: actorIdOf(actor) } },
      select: { messages: true },
    });
    if (!row) return [];
    const parsed = StoredMessages.safeParse(row.messages);
    return parsed.success ? parsed.data.slice(-HISTORY_STORED) : [];
  } catch {
    console.error("[ai] history load failed");
    return [];
  }
}

type Persist = {
  ctx: ToolCtx;
  history: StoredMessage[];
  input: string;
  output: string;
  toolCalls: unknown;
  flagged: boolean;
  source: ChatSource;
  errorCode?: string;
};

/** Save AiConversation (last 20) + AiLog. Failures never break the reply. */
async function persist(p: Persist): Promise<void> {
  // Canned fallback replies are logged but not kept as chat history: the model would copy them on later turns.
  const canned = new Set([TEXT.emptyReply("en"), TEXT.emptyReply("km")]);
  const keepTurn = p.source !== "fallback" && !canned.has(p.output);
  const messages: StoredMessage[] = (keepTurn ? [
    ...p.history,
    { role: "user" as const, content: p.input },
    { role: "assistant" as const, content: p.output },
  ] : p.history).slice(-HISTORY_STORED);

  try {
    await prisma.aiConversation.upsert({
      where: { actorType_actorId: { actorType: p.ctx.actorType, actorId: p.ctx.actorId } },
      create: { actorType: p.ctx.actorType, actorId: p.ctx.actorId, storeId: p.ctx.storeId, messages: toJson(messages) },
      update: { storeId: p.ctx.storeId, messages: toJson(messages) },
    });
  } catch {
    console.error("[ai] conversation save failed");
  }

  try {
    await prisma.aiLog.create({
      data: {
        actorType: p.ctx.actorType,
        actorId: p.ctx.actorId,
        storeId: p.ctx.storeId,
        input: p.input,
        toolCalls: toJson(p.toolCalls),
        output: p.output,
        flagged: p.flagged,
        source: p.source,
        errorCode: p.errorCode ?? null,
      },
    });
  } catch {
    console.error("[ai] log save failed");
  }
}

// ───────────────────────── Helpers ─────────────────────────

// In-process reservation, taken synchronously before any await: turns still waiting on the model
// are counted too, so a burst of parallel requests cannot pass the per-minute limit (AiLog rows are
// only written when a turn ends). The AiLog count below still covers restarts.
const recentTurns = new Map<string, number[]>();
function reserveTurn(actor: AiActor): boolean {
  const key = `${actor.type}:${actorIdOf(actor)}`;
  const now = Date.now();
  const times = (recentTurns.get(key) ?? []).filter((t) => now - t < 60_000);
  if (times.length >= RATE_LIMIT_PER_MIN) {
    recentTurns.set(key, times);
    return false;
  }
  times.push(now);
  recentTurns.set(key, times);
  if (recentTurns.size > 5000) {
    for (const [k, v] of recentTurns) if (v.every((t) => now - t >= 60_000)) recentTurns.delete(k);
  }
  return true;
}

async function countRecent(actor: AiActor): Promise<number> {
  return prisma.aiLog.count({
    where: { actorType: actor.type, actorId: actorIdOf(actor), createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
}

function safeMenu(ctx: ToolCtx): QuickReply[] {
  try {
    return menuReplies(ctx).slice(0, 3);
  } catch {
    return [];
  }
}

async function safeValidate(replies: QuickReply[], ctx: ToolCtx): Promise<QuickReply[]> {
  if (replies.length === 0) return [];
  try {
    return (await validateQuickReplies(replies, ctx)).slice(0, 3);
  } catch {
    return [];
  }
}

function toModelMessages(history: StoredMessage[], userText: string): ModelMessage[] {
  const prior: ModelMessage[] = history.slice(-HISTORY_FOR_MODEL).map((m): ModelMessage =>
    m.role === "user" ? { role: "user", content: wrapUser(m.content) } : { role: "assistant", content: m.content },
  );
  return [...prior, { role: "user", content: wrapUser(userText) }];
}

function buildInstructions(ctx: ToolCtx): SystemModelMessage {
  const providerOptions = systemProviderOptions();
  return providerOptions
    ? { role: "system", content: systemPrompt(ctx), providerOptions }
    : { role: "system", content: systemPrompt(ctx) };
}

// ───────────────────────── Main ─────────────────────────

export async function runChat(input: { actor: AiActor; message: string }): Promise<ChatResult> {
  // 1. Validate (actor comes from the session; checked defensively).
  const actorParsed = ActorSchema.safeParse(input.actor);
  if (!actorParsed.success) throw new AppError("UNAUTHORIZED", "Not signed in", 401);
  const actor = actorParsed.data as AiActor;
  const raw = RawMessage.safeParse({ message: input.message });
  if (!raw.success) throw new AppError("VALIDATION", "Message is too long");

  // 2. Sanitize.
  const { text, flagged } = sanitizeMessage(raw.data.message);
  if (!SanitizedMessage.safeParse(text).success) throw new AppError("VALIDATION", "Message is required");
  const lang: Lang = detectLang(text);

  // 3. Rate limit (not logged).
  if (!reserveTurn(actor) || (await countRecent(actor)) >= RATE_LIMIT_PER_MIN) {
    return { reply: TEXT.rateLimited(lang), pendingActions: [], quickReplies: [], flagged, source: "fallback" };
  }

  // 4. Fast path.
  const ctx = await buildToolCtx(actor, lang);
  const history = await loadHistory(actor);

  let fast: Awaited<ReturnType<typeof runFastPath>> = null;
  try {
    fast = await runFastPath(ctx, text);
  } catch {
    console.error("[ai] fast path failed");
    fast = null;
  }
  if (fast) {
    const reply = toPlainText(fast.reply);
    const quickReplies = fast.quickReplies.slice(0, 3);
    await persist({ ctx, history, input: text, output: reply, toolCalls: { fastpath: fast.name }, flagged, source: "fastpath" });
    return { reply, pendingActions: [], quickReplies, flagged, source: "fastpath" };
  }

  // 5. No AI key → menu fallback.
  if (!isAiConfigured()) {
    const reply = TEXT.useButtons(lang);
    const quickReplies = safeMenu(ctx);
    await persist({ ctx, history, input: text, output: reply, toolCalls: [], flagged, source: "fallback", errorCode: "NO_AI_KEY" });
    return { reply, pendingActions: [], quickReplies, flagged, source: "fallback" };
  }

  // 6. Model.
  const turn = newTurn();
  const isCustomer = actor.type === "CUSTOMER";
  try {
    const stepLimit = isCustomer ? 3 : 5;
    const result = await generateText({
      model: getModel(isCustomer ? "customer" : "staff"),
      instructions: buildInstructions(ctx),
      messages: toModelMessages(history, text),
      tools: buildActorTools(ctx, turn),
      stopWhen: stepCountIs(stepLimit),
      // Last step: no tools, so the model always ends with a text answer (never only tool calls).
      prepareStep: ({ stepNumber }) => (stepNumber >= stepLimit - 1 ? { toolChoice: "none" as const } : undefined),
      // No hidden reasoning: thinking tokens used the whole output budget and left the reply empty.
      // Providers that cannot disable it fall back to their lowest setting.
      reasoning: "none",
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: 0.3,
      abortSignal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
      maxRetries: 1,
    });

    // 7. Pending actions were created by write tools (registry).
    const pendingActions = turn.pendingActions.slice();

    // 8. Output.
    // Text may come with a tool-call step, not only the last step.
    const allText = joinStepTexts(result.steps.map((st) => ({ text: st.text, calledTools: st.toolCalls.length > 0 })));
    let reply = toPlainText(allText);
    // No text from the model: approval card text, else the data of the last read tool, else the canned reply.
    if (!reply && pendingActions.length > 0) reply = TEXT.reviewActions(lang);
    if (!reply) reply = toPlainText(replyFromToolResults(result.steps.flatMap((st) => st.toolResults), lang));
    if (!reply) reply = TEXT.emptyReply(lang);
    let quickReplies = await safeValidate(turn.quickReplies, ctx);
    // No chips from the model (and no approval card) → the role menu, so the user always has a next step.
    if (pendingActions.length === 0 && quickReplies.length === 0) quickReplies = safeMenu(ctx);

    await persist({ ctx, history, input: text, output: reply, toolCalls: turn.toolCalls, flagged, source: "model" });
    return { reply, pendingActions, quickReplies, flagged, source: "model" };
  } catch (e) {
    const errorCode = providerErrorCode(e);
    console.error(`[ai] model call failed: ${errorCode}`);
    const reply = TEXT.unavailable(lang);
    const quickReplies = safeMenu(ctx);
    // Pending actions already created before the failure stay visible so the user can still approve/reject them.
    const pendingActions = turn.pendingActions.slice();
    await persist({ ctx, history, input: text, output: reply, toolCalls: turn.toolCalls, flagged, source: "fallback", errorCode });
    return { reply, pendingActions, quickReplies, flagged, source: "fallback" };
  }
}
