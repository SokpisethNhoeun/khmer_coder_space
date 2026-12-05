import type { Metadata } from 'next';
import { getMainStore, listAiLogs } from '@shop/core';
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
  const [logs, main] = await Promise.all([
    listAiLogs({ flagged: flaggedOnly ? true : undefined, limit: 100 }),
    getMainStore()
  ]);
  return (
    <PageContainer pageTitle='AI logs' pageDescription='Last 100 AI assistant messages. Flagged = possible prompt injection.'>
      <AiLogsView logs={logs} flaggedOnly={flaggedOnly} mainStoreId={main.id} />
    </PageContainer>
  );
}
