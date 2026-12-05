/**
 * Tool registry (§8 steps 7 + Safety rules).
 * - defineTool: one typed definition per tool (zod input, kind read | write | notify).
 * - buildToolCtx: scope from the session actor only (never from the model).
 * - buildTools: AI SDK tool set. Read/notify tools run; write tools ONLY create a PendingAction (5 min)
 *   and return { status: "awaiting_user_approval", summary }.
 */
import { tool, type ToolSet } from "ai";
import type { z } from "zod";
import { prisma, type Prisma } from "@shop/db";
import { getMainStore, getStoreById, isAppError } from "@shop/core";
import type { AiActor, AnyToolDef, Lang, ReadToolDef, ToolCallLog, ToolCtx, TurnState, WriteToolDef } from "../types";

export const PENDING_ACTION_TTL_MS = 5 * 60 * 1000;
/** Hard cap on approval cards created in one chat turn. */
export const MAX_PENDING_PER_TURN = 3;

/** Typed helper: infers the args type of `run` / `summarize` from the zod `input` schema. */
export function defineTool<S extends z.ZodType>(def: ReadToolDef<S>): ReadToolDef<S>;
export function defineTool<S extends z.ZodType>(def: WriteToolDef<S>): WriteToolDef<S>;
export function defineTool<S extends z.ZodType>(def: ReadToolDef<S> | WriteToolDef<S>): ReadToolDef<S> | WriteToolDef<S> {
  return def;
}

/** Actor id as stored in AiLog / PendingAction / AiConversation. */
export function actorIdOf(actor: AiActor): string {
  return actor.type === "CUSTOMER" ? actor.customerId : actor.userId;
}

/** Scope for tools, built from the session actor. ADMIN → the main store. */
export async function buildToolCtx(actor: AiActor, lang: Lang = "en"): Promise<ToolCtx> {
  const store = actor.type === "ADMIN" ? await getMainStore() : await getStoreById(actor.storeId);
  return {
    actor,
    actorType: actor.type,
    actorId: actorIdOf(actor),
    storeId: store.id,
    storeSlug: store.slug,
    storeName: store.name,
    isMainStore: store.isMain,
    lang,
  };
}

/** Plain JSON copy (for Prisma Json columns). */
export function toJson(v: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(v ?? null)) as Prisma.InputJsonValue;
}

/** Safe, short message for a tool error (AppError messages are user-facing; anything else is generic). */
export function toolErrorMessage(e: unknown): string {
  if (isAppError(e)) return e.message;
  return "This action could not be completed right now.";
}

function record(turn: TurnState, entry: ToolCallLog): void {
  turn.toolCalls.push(entry);
}

/** Create the PendingAction row for a validated write-tool call. */
export async function createPendingAction(ctx: ToolCtx, toolName: string, args: unknown, summary: string): Promise<{ id: string; summary: string }> {
  const row = await prisma.pendingAction.create({
    data: {
      actorType: ctx.actorType,
      actorId: ctx.actorId,
      storeId: ctx.storeId,
      tool: toolName,
      args: toJson(args),
      summary: summary.slice(0, 500),
      expiresAt: new Date(Date.now() + PENDING_ACTION_TTL_MS),
    },
    select: { id: true, summary: true },
  });
  return row;
}

/** AI SDK tool set for the given definitions. `ctx` and `turn` are closed over; the model never sees or sets scope. */
export function buildTools(defs: AnyToolDef[], ctx: ToolCtx, turn: TurnState): ToolSet {
  const set: ToolSet = {};
  for (const def of defs) {
    set[def.name] = tool({
      description: def.description,
      inputSchema: def.input,
      execute: async (raw: unknown) => {
        const parsed = (def.input as z.ZodType).safeParse(raw);
        if (!parsed.success) {
          record(turn, { name: def.name, kind: def.kind, args: raw, ok: false, error: "VALIDATION" });
          return { error: "Invalid input", issues: parsed.error.issues.map((i: { path: PropertyKey[]; message: string }) => `${i.path.join(".")}: ${i.message}`).slice(0, 5) };
        }
        const args: unknown = parsed.data;
        try {
          if (def.kind === "write") {
            if (turn.pendingActions.length >= MAX_PENDING_PER_TURN) {
              record(turn, { name: def.name, kind: def.kind, args, ok: false, error: "TOO_MANY_ACTIONS" });
              return { error: "Too many actions in one message. Ask the user to approve the existing ones first." };
            }
            const summary = await def.summarize(args, ctx);
            const action = await createPendingAction(ctx, def.name, args, summary);
            turn.pendingActions.push(action);
            record(turn, { name: def.name, kind: def.kind, args, ok: true });
            return { status: "awaiting_user_approval", summary: action.summary };
          }
          const result = await def.run(args, ctx, turn);
          record(turn, { name: def.name, kind: def.kind, args, ok: true });
          return result;
        } catch (e) {
          const message = toolErrorMessage(e);
          record(turn, { name: def.name, kind: def.kind, args, ok: false, error: isAppError(e) ? e.code : "TOOL_ERROR" });
          return { error: message };
        }
      },
    }) as ToolSet[string];
  }
  return set;
}
