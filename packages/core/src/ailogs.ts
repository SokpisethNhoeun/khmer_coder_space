import { prisma } from "@shop/db";
import { iso } from "./internal";

export type AiLogRow = { id: string; actorType: "CUSTOMER" | "ADMIN" | "RESELLER"; actorId: string; storeId: string | null; input: string; output: string; source: string | null; flagged: boolean; createdAt: string };

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

function clampLimit(v: unknown): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(1, n));
}

/** Admin: last N (default 100) AI log rows, optional flagged filter. */
export async function listAiLogs(filter?: { flagged?: boolean; limit?: number }): Promise<AiLogRow[]> {
  const flagged = typeof filter?.flagged === "boolean" ? filter.flagged : undefined;
  const rows = await prisma.aiLog.findMany({
    where: flagged === undefined ? {} : { flagged },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: clampLimit(filter?.limit),
    // toolCalls / errorCode deliberately not selected — not part of AiLogRow.
    select: { id: true, actorType: true, actorId: true, storeId: true, input: true, output: true, source: true, flagged: true, createdAt: true },
  });
  return rows.map((r) => ({
    id: r.id,
    actorType: r.actorType as AiLogRow["actorType"],
    actorId: r.actorId,
    storeId: r.storeId,
    input: r.input,
    output: r.output,
    source: r.source,
    flagged: r.flagged,
    createdAt: iso(r.createdAt),
  }));
}
