export type AiLogRow = { id: string; actorType: "CUSTOMER" | "ADMIN" | "RESELLER"; actorId: string; storeId: string | null; input: string; output: string; source: string | null; flagged: boolean; createdAt: string };
/** Admin: last N (default 100) AI log rows, optional flagged filter. */
export async function listAiLogs(filter?: { flagged?: boolean; limit?: number }): Promise<AiLogRow[]> { throw new Error("NOT_IMPLEMENTED"); }

