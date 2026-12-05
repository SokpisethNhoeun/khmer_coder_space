'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus } from 'lucide-react';
import { sileo } from 'sileo';
import type { AdminProductRow } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DataTable, type ColumnDef } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { fetcher } from '@/lib/client/fetcher';
import { money } from '@/lib/client/format';
import { ProductFormDialog } from './ProductFormDialog';

type Props = { gameId: string; products: AdminProductRow[] };

function ActiveToggle({ product }: { product: AdminProductRow }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      await fetcher<AdminProductRow>(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        body: { active: next }
      });
      sileo.success({ title: next ? 'Package activated' : 'Package deactivated' });
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='flex items-center gap-2'>
      <Switch
        checked={product.active}
        disabled={busy}
        onCheckedChange={(next) => void toggle(next)}
        aria-label={product.active ? 'Deactivate package' : 'Activate package'}
      />
      <StatusBadge status={product.active ? 'ACTIVE' : 'INACTIVE'} />
    </div>
  );
}

/** Packages of one game: table + add/edit dialog + inline active switch (no deletes). */
export function ProductsTable({ gameId, products }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProductRow | null>(null);

  const nextSortOrder = useMemo(
    () => products.reduce((max, p) => Math.max(max, p.sortOrder), -1) + 1,
    [products]
  );

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }

  const columns = useMemo<ColumnDef<AdminProductRow>[]>(
    () => [
      { accessorKey: 'name', header: 'Package' },
      {
        accessorKey: 'basePrice',
        header: 'Base price',
        cell: ({ row }) => <span className='tabular-nums'>{money(row.original.basePrice)}</span>
      },
      {
        accessorKey: 'sortOrder',
        header: 'Order',
        cell: ({ row }) => <span className='tabular-nums'>{row.original.sortOrder}</span>
      },
      {
        id: 'active',
        header: 'Status',
        cell: ({ row }) => <ActiveToggle product={row.original} />
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className='flex justify-end'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => {
                setEditing(row.original);
                setOpen(true);
              }}
            >
              <Pencil />
              Edit
            </Button>
          </div>
        )
      }
    ],
    []
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={products}
        searchKey='name'
        searchPlaceholder='Search packages...'
        toolbar={
          <Button size='sm' className='ml-auto' onClick={openCreate}>
            <Plus />
            Add package
          </Button>
        }
      />
      <ProductFormDialog
        open={open}
        onOpenChange={setOpen}
        gameId={gameId}
        product={editing}
        nextSortOrder={nextSortOrder}
      />
    </>
  );
}

export default ProductsTable;
