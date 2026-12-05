'use client';

import { useRouter } from 'next/navigation';
import { sileo } from 'sileo';
import { CirclePause, CirclePlay } from 'lucide-react';
import type { ResellerRow } from '@shop/core/client';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { fetcher } from '@/lib/client/fetcher';

/** Suspend (ACTIVE) / Activate (SUSPENDED). Other store statuses have no admin actions. */
export function ResellerActions({ reseller }: { reseller: ResellerRow }) {
  const router = useRouter();

  async function setStatus(status: 'ACTIVE' | 'SUSPENDED', title: string) {
    await fetcher<{ ok: true }>(`/api/admin/resellers/${encodeURIComponent(reseller.storeId)}`, {
      method: 'PATCH',
      body: { status }
    });
    sileo.success({ title });
    router.refresh();
  }

  if (reseller.status === 'ACTIVE') {
    return (
      <div className='flex justify-end'>
        <ConfirmDialog
          trigger={
            <Button size='sm' variant='outline'>
              <CirclePause />
              Suspend
            </Button>
          }
          title={`Suspend ${reseller.storeName}?`}
          description='The store shows "Store unavailable" and takes no new orders. Balances are not touched.'
          confirmText='Suspend store'
          destructive
          onConfirm={() => setStatus('SUSPENDED', `${reseller.storeName} suspended`)}
        />
      </div>
    );
  }

  if (reseller.status === 'SUSPENDED') {
    return (
      <div className='flex justify-end'>
        <ConfirmDialog
          trigger={
            <Button size='sm' variant='outline'>
              <CirclePlay />
              Activate
            </Button>
          }
          title={`Activate ${reseller.storeName}?`}
          description='The store opens again and accepts orders.'
          confirmText='Activate store'
          onConfirm={() => setStatus('ACTIVE', `${reseller.storeName} activated`)}
        />
      </div>
    );
  }

  return null;
}

export default ResellerActions;
