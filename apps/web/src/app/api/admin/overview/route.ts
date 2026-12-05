import { handle, json } from '@/lib/api';
import { requireAdmin } from '@/lib/session';
import { loadOverview } from '@/components/admin/overview/load-overview';

export const dynamic = 'force-dynamic';

/** GET /api/admin/overview — platform KPIs, 14-day sales, top products, recent orders. */
export const GET = handle(async () => {
  await requireAdmin();
  return json(await loadOverview());
});
