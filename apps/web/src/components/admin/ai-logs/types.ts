/** Client-safe copy of the AiLogRow shape returned by listAiLogs (@shop/core ailogs.ts — server-only module). */
export type AiLogItem = {
  id: string;
  actorType: 'CUSTOMER' | 'ADMIN' | 'RESELLER';
  actorId: string;
  storeId: string | null;
  input: string;
  output: string;
  source: string | null;
  flagged: boolean;
  createdAt: string;
};
