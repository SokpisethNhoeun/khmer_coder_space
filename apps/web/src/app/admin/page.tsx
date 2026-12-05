import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { loadOverview } from '@/components/admin/overview/load-overview';
import { OverviewView } from '@/components/admin/overview/OverviewView';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Overview' };

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const data = await loadOverview();
  return (
    <PageContainer pageTitle='Overview' pageDescription='Sales, orders and resellers across all stores.'>
      <OverviewView data={data} />
    </PageContainer>
  );
}
