import { z } from 'zod';
import { STORE_STATUSES, listResellers } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { ResellersTable } from '@/components/admin/resellers/ResellersTable';
import { requireAdminPage } from '@/lib/session';

const StatusParam = z.enum(STORE_STATUSES).optional().catch(undefined);

type Props = { searchParams: Promise<{ status?: string }> };

export default async function AdminResellersPage({ searchParams }: Props) {
  await requireAdminPage();
  const status = StatusParam.parse((await searchParams).status);
  const resellers = await listResellers({ status });

  return (
    <PageContainer pageTitle='Resellers' pageDescription='Reseller stores, balances and sales. Suspend or activate a store.'>
      <ResellersTable resellers={resellers} status={status ?? null} />
    </PageContainer>
  );
}
