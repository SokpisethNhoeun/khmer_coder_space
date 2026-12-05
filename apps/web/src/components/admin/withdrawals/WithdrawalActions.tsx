'use client';

import { useRouter } from 'next/navigation';
import { sileo } from 'sileo';
import { XCircle } from 'lucide-react';
import type { WithdrawalView } from '@shop/core/client';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { apiPost } from '@/lib/client/fetcher';
import { money } from '@/lib/client/format';
import { MarkPaidDialog } from './MarkPaidDialog';

/** Mark paid / Reject — PENDING withdrawals only. */
export function WithdrawalActions({ withdrawal }: { withdrawal: WithdrawalView }) {
  const router = useRouter();
  if (withdrawal.status !== 'PENDING') return null;
  const isDeposit = withdrawal.source === 'DEPOSIT';
  const base = `/api/admin/withdrawals/${encodeURIComponent(withdrawal.id)}`;

  async function markPaid(note: string | undefined) {
    await apiPost<{ ok: true }>(`${base}/paid`, note ? { note } : {});
    sileo.success({ title: isDeposit ? 'Marked paid, store closed' : 'Withdrawal marked paid' });
    router.refresh();
  }

  async function reject(note: string | undefined) {
    await apiPost<{ ok: true }>(`${base}/reject`, { note: note ?? '' });
    sileo.success({ title: 'Withdrawal rejected' });
    router.refresh();
  }

  return (
    <div className='flex justify-end gap-2'>
      <MarkPaidDialog withdrawal={withdrawal} onConfirm={markPaid} />
      <ConfirmDialog
        trigger={
          <Button size='sm' variant='outline'>
            <XCircle />
            Reject
          </Button>
        }
        title={`Reject ${money(withdrawal.amount)} withdrawal?`}
        description={
          isDeposit
            ? `${money(withdrawal.amount)} goes back to the store's deposit wallet and ${withdrawal.storeName} returns to ACTIVE.`
            : `${money(withdrawal.amount)} is reversed back to ${withdrawal.storeName}'s earnings wallet.`
        }
        confirmText='Reject'
        withReason
        reasonLabel='Note to reseller'
        destructive
        onConfirm={reject}
      />
    </div>
  );
}

export default WithdrawalActions;
