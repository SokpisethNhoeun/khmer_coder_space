import { z } from 'zod';
import { listAiLogs } from '@shop/core';
import { handle, json, parseQuery } from '@/lib/api';
import { requireAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

const AiLogsQuery = z.object({
  flagged: z.enum(['1', '0', 'true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

/** GET /api/admin/ai-logs?flagged=1 — last 100 AI log rows (optional flagged filter). */
export const GET = handle(async (req) => {
  await requireAdmin();
  const q = parseQuery(req, AiLogsQuery);
  const flagged = q.flagged === '1' || q.flagged === 'true' ? true : undefined;
  return json(await listAiLogs({ flagged, limit: q.limit ?? 100 }));
});
