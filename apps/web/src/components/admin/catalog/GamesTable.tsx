'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Package, Pencil, Plus, Star } from 'lucide-react';
import type { AdminGameRow } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import { DataTable, type ColumnDef } from '@/components/admin/DataTable';
import { ImagePreview } from '@/components/admin/ImagePreview';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { GameFormDialog } from './GameFormDialog';
import { CATEGORY_LABELS, PRESET_LABELS } from './labels';

type Props = { games: AdminGameRow[] };

/** Admin catalog: games table + add/edit game dialog. Products are managed on /admin/catalog/[id]. */
export function GamesTable({ games }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminGameRow | null>(null);

  const nextSortOrder = useMemo(
    () => games.reduce((max, g) => Math.max(max, g.sortOrder), -1) + 1,
    [games]
  );

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }

  function openEdit(game: AdminGameRow) {
    setEditing(game);
    setOpen(true);
  }

  const columns = useMemo<ColumnDef<AdminGameRow>[]>(
    () => [
      {
        id: 'image',
        header: '',
        cell: ({ row }) => <ImagePreview src={row.original.imageUrl} name={row.original.name} className='size-10' />
      },
      {
        accessorKey: 'name',
        header: 'Game',
        cell: ({ row }) => (
          <div className='flex min-w-0 flex-col'>
            <span className='flex items-center gap-1.5 font-medium'>
              {row.original.name}
              {row.original.popular && (
                <Star className='size-3.5 fill-amber-400 text-amber-400' aria-label='Popular' />
              )}
            </span>
            <span className='text-muted-foreground truncate text-xs'>
              {row.original.tagline || row.original.slug}
            </span>
          </div>
        )
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => CATEGORY_LABELS[row.original.category]
      },
      {
        accessorKey: 'inputPreset',
        header: 'Input',
        cell: ({ row }) => <span className='text-muted-foreground'>{PRESET_LABELS[row.original.inputPreset]}</span>
      },
      {
        id: 'products',
        header: 'Packages',
        cell: ({ row }) => {
          const total = row.original.products.length;
          const active = row.original.products.filter((p) => p.active).length;
          return (
            <span className='tabular-nums'>
              {active}
              <span className='text-muted-foreground'> / {total}</span>
            </span>
          );
        }
      },
      {
        accessorKey: 'sortOrder',
        header: 'Order',
        cell: ({ row }) => <span className='tabular-nums'>{row.original.sortOrder}</span>
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.active ? 'ACTIVE' : 'INACTIVE'} />
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className='flex justify-end gap-1'>
            <Button variant='ghost' size='sm' onClick={() => openEdit(row.original)}>
              <Pencil />
              Edit
            </Button>
            <Button
              variant='outline'
              size='sm'
              nativeButton={false}
              render={<Link href={`/admin/catalog/${row.original.id}`} />}
            >
              <Package />
              Packages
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
        data={games}
        searchKey='name'
        searchPlaceholder='Search games...'
        toolbar={
          <Button size='sm' className='ml-auto' onClick={openCreate}>
            <Plus />
            Add game
          </Button>
        }
      />
      <GameFormDialog open={open} onOpenChange={setOpen} game={editing} nextSortOrder={nextSortOrder} />
    </>
  );
}

export default GamesTable;
