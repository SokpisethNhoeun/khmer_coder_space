'use client';

import { useRouter } from 'next/navigation';
import { sileo } from 'sileo';
import { Ban, CheckCircle2, RotateCcw } from 'lucide-react';
import type { OrderView } from '@shop/core/client';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { apiPost } from '@/lib/client/fetcher';

/** Deliver / Fail (PAID, PROCESSING) and Refund (FAILED). Other statuses show no actions. */
export function OrderActions({ order }: { order: OrderView }) {
  const router = useRouter();
  const open = order.status === 'PAID' || order.status === 'PROCESSING';
  const failed = order.status === 'FAILED';
  if (!open && !failed) return null;

  async function run(action: 'deliver' | 'fail' | 'refund', body: Record<string, string>, title: string) {
    await apiPost<{ ok: true }>(`/api/admin/orders/${encodeURIComponent(order.id)}/${action}`, body);
    sileo.success({ title });
    router.refresh();
  }

  return (
    <div className='flex justify-end gap-2'>
      {open && (
        <ConfirmDialog
          trigger={
            <Button size='sm' variant='outline'>
              <CheckCircle2 />
              Deliver
            </Button>
          }
          title={`Deliver ${order.code}?`}
          description='Marks the order as delivered. Reseller profit is credited once.'
          confirmText='Mark delivered'
          onConfirm={() => run('deliver', {}, `${order.code} delivered`)}
        />
      )}
      {open && (
        <ConfirmDialog
          trigger={
            <Button size='sm' variant='outline'>
              <Ban />
              Fail
            </Button>
          }
          title={`Fail ${order.code}?`}
          description='The customer and admin are emailed with this reason. No profit is credited.'
          confirmText='Mark failed'
          withReason
          reasonLabel='Fail reason'
          destructive
          onConfirm={(reason) => run('fail', { reason: reason ?? '' }, `${order.code} marked failed`)}
        />
      )}
      {failed && (
        <ConfirmDialog
          trigger={
            <Button size='sm' variant='outline'>
              <RotateCcw />
              Refund
            </Button>
          }
          title={`Refund ${order.code}?`}
          description='Mark refunded (refund paid outside the app).'
          confirmText='Mark refunded'
          onConfirm={() => run('refund', {}, `${order.code} marked refunded`)}
        />
      )}
    </div>
  );
}

export default OrderActions;
