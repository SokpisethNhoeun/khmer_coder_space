import type { Metadata } from 'next';
import { getMainStore, listAiLogs, listResellers } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { AiLogsView } from '@/components/admin/ai-logs/AiLogsView';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AI logs' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminAiLogsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  const raw = Array.isArray(sp.flagged) ? sp.flagged[0] : sp.flagged;
  const flaggedOnly = raw === '1' || raw === 'true';
  const [logs, main, resellers] = await Promise.all([
    listAiLogs({ flagged: flaggedOnly ? true : undefined, limit: 100 }),
    getMainStore(),
    listResellers()
  ]);
  // storeId -> readable slug for the Store column (falls back to the raw id for unknown stores).
  const storeLabels: Record<string, string> = { [main.id]: 'main' };
  for (const r of resellers) storeLabels[r.storeId] = r.slug;
  return (
    <PageContainer pageTitle='AI logs' pageDescription='Last 100 AI assistant messages. Flagged = possible prompt injection.'>
      <AiLogsView logs={logs} flaggedOnly={flaggedOnly} storeLabels={storeLabels} />
    </PageContainer>
  );
}
