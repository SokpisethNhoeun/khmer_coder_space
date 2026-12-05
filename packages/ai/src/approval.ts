/**
 * decideAction (§8 "Approval", A.4.1 item 10).
 * Reload the PendingAction from the DB → actorType + actorId + storeId must match exactly (else "not found")
 * → PENDING → not expired (else mark EXPIRED) → reject → REJECTED; approve → write tool allow-listed for the role
 * → re-validate args with the SAME zod schema → conditional claim (PENDING → APPROVED, expiresAt > now, count 1)
 * → run once → EXECUTED / FAILED with result.
 */
import { z } from "zod";
import { prisma } from "@shop/db";
import { isAppError } from "@shop/core";
import type { AiActor, DecideResult, ExecResult, ToolCtx } from "./types";
import { detectLang } from "./lang";
import { actorIdOf, buildToolCtx, toJson } from "./tools/registry";
import { findTool } from "./tools/index";

const NOT_FOUND = "Action not found.";
const EXPIRED = "This action expired. Please ask again.";
const NOT_ALLOWED = "This action is not allowed.";
const INVALID = "This action is no longer valid. Please ask again.";
const GENERIC_FAIL = "Could not complete this action.";

const idSchema = z.string().trim().min(1).max(64);

const actorSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("CUSTOMER"), customerId: idSchema, storeId: idSchema }),
  z.object({ type: z.literal("ADMIN"), userId: idSchema }),
  z.object({ type: z.literal("RESELLER"), userId: idSchema, storeId: idSchema }),
]);

const inputSchema = z.object({
  actor: actorSchema,
  actionId: z.string().min(1).max(64),
  decision: z.enum(["approve", "reject"]),
});

function statusMessage(status: string): string {
  switch (status) {
    case "APPROVED":
    case "EXECUTED":
      return "This action was already approved.";
    case "REJECTED":
      return "This action was already cancelled.";
    case "EXPIRED":
      return EXPIRED;
    case "FAILED":
      return "This action already failed. Please ask again.";
    default:
      return "This action was already handled.";
  }
}

/** Mark a still-PENDING row with a terminal status (conditional — never overwrites a concurrent decision). */
async function closePending(id: string, status: "EXPIRED" | "FAILED" | "REJECTED", result?: unknown): Promise<number> {
  const res = await prisma.pendingAction.updateMany({
    where: { id, status: "PENDING" },
    data: { status, decidedAt: new Date(), ...(result !== undefined ? { result: toJson(result) } : {}) },
  });
  return res.count;
}

export async function runDecideAction(input: { actor: AiActor; actionId: string; decision: "approve" | "reject" }): Promise<DecideResult> {
  const parsedInput = inputSchema.safeParse(input);
  if (!parsedInput.success) return { ok: false, message: NOT_FOUND };
  const { actionId, decision } = parsedInput.data;
  // Use the session actor object (validated shape) — never anything from the row or the model.
  const actor = input.actor;

  const row = await prisma.pendingAction.findUnique({ where: { id: actionId } });
  if (!row) return { ok: false, message: NOT_FOUND };
  if (row.actorType !== actor.type || row.actorId !== actorIdOf(actor)) return { ok: false, message: NOT_FOUND };

  let ctx: ToolCtx;
  try {
    ctx = await buildToolCtx(actor, detectLang(row.summary));
  } catch (e) {
    if (isAppError(e)) return { ok: false, message: NOT_FOUND };
    throw e;
  }
  if (row.storeId === null || row.storeId !== ctx.storeId) return { ok: false, message: NOT_FOUND };

  if (row.status !== "PENDING") return { ok: false, message: statusMessage(row.status) };

  const now = new Date();
  if (row.expiresAt.getTime() <= now.getTime()) {
    await closePending(row.id, "EXPIRED");
    return { ok: false, message: EXPIRED };
  }

  if (decision === "reject") {
    const count = await closePending(row.id, "REJECTED");
    if (count !== 1) return { ok: false, message: "This action was already handled." };
    return { ok: true, message: "Cancelled." };
  }

  // approve: the tool must be allow-listed for this role AND a write tool.
  const def = findTool(actor.type, row.tool);
  if (!def || def.kind !== "write") {
    await closePending(row.id, "FAILED", { error: "TOOL_NOT_ALLOWED" });
    return { ok: false, message: NOT_ALLOWED };
  }

  // Re-validate the stored args with the same zod schema used when the action was proposed.
  const parsedArgs = def.input.safeParse(row.args);
  if (!parsedArgs.success) {
    await closePending(row.id, "FAILED", { error: "VALIDATION" });
    return { ok: false, message: INVALID };
  }

  // Conditional claim: exactly one caller can move PENDING → APPROVED, and only before expiry.
  const claim = await prisma.pendingAction.updateMany({
    where: { id: row.id, status: "PENDING", expiresAt: { gt: now } },
    data: { status: "APPROVED", decidedAt: now },
  });
  if (claim.count !== 1) return { ok: false, message: "This action was already handled or has expired." };

  // Run once.
  let exec: ExecResult;
  try {
    exec = await def.run(parsedArgs.data, ctx);
  } catch (e) {
    const code = isAppError(e) ? e.code : "EXEC_ERROR";
    await prisma.pendingAction.update({
      where: { id: row.id },
      data: { status: "FAILED", result: toJson({ error: code }) },
    });
    return { ok: false, message: isAppError(e) ? e.message : GENERIC_FAIL };
  }

  // Outside the try: a failure to record EXECUTED must never mark an already-executed action FAILED.
  await prisma.pendingAction.update({
    where: { id: row.id },
    data: { status: "EXECUTED", result: toJson({ message: exec.message, attachments: exec.attachments }) },
  });
  const result: DecideResult = { ok: true, message: exec.message };
  if (exec.attachments !== undefined) result.attachments = exec.attachments;
  return result;
}
