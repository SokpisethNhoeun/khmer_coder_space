import { z } from 'zod';
import { WITHDRAWAL_STATUSES, listWithdrawals } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { WithdrawalsTable } from '@/components/admin/withdrawals/WithdrawalsTable';
import { requireAdminPage } from '@/lib/session';

const StatusParam = z.enum(WITHDRAWAL_STATUSES).optional().catch(undefined);

type Props = { searchParams: Promise<{ status?: string }> };

export default async function AdminWithdrawalsPage({ searchParams }: Props) {
  await requireAdminPage();
  const status = StatusParam.parse((await searchParams).status);
  const rows = await listWithdrawals({ status });
  // PENDING first (they need action); otherwise keep the service order.
  const withdrawals = [...rows.filter((w) => w.status === 'PENDING'), ...rows.filter((w) => w.status !== 'PENDING')];

  return (
    <PageContainer
      pageTitle='Withdrawals'
      pageDescription='Pending withdrawals first. Mark paid after sending the money, or reject with a note.'
    >
      <WithdrawalsTable withdrawals={withdrawals} status={status ?? null} />
    </PageContainer>
  );
}
