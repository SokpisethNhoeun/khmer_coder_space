'use client';

import { ShieldAlert } from 'lucide-react';
import type { ColumnDef } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatDate } from '@/lib/client/format';
import type { AiLogItem } from './types';

function storeLabel(row: AiLogItem, storeLabels: Record<string, string>): string {
  if (!row.storeId) return '-';
  return storeLabels[row.storeId] ?? row.storeId;
}

/** Plain text, truncated to one line; full text in the title tooltip. */
function TruncatedText({ text }: { text: string }) {
  return (
    <span className='block max-w-72 truncate' title={text}>
      {text || '-'}
    </span>
  );
}

export function aiLogColumns(storeLabels: Record<string, string>): ColumnDef<AiLogItem>[] {
  return [
    {
      id: 'time',
      header: 'Time',
      cell: ({ row }) => (
        <span className='text-muted-foreground whitespace-nowrap'>{formatDate(row.original.createdAt)}</span>
      )
    },
    {
      accessorKey: 'actorType',
      header: 'Actor',
      cell: ({ row }) => <span className='text-xs font-medium'>{row.original.actorType}</span>
    },
    {
      id: 'store',
      header: 'Store',
      cell: ({ row }) => {
        const label = storeLabel(row.original, storeLabels);
        return (
          <span className='block max-w-28 truncate font-mono text-xs' title={row.original.storeId ?? undefined}>
            {label}
          </span>
        );
      }
    },
    {
      accessorKey: 'input',
      header: 'Input',
      cell: ({ row }) => <TruncatedText text={row.original.input} />
    },
    {
      accessorKey: 'output',
      header: 'Output',
      cell: ({ row }) => <TruncatedText text={row.original.output} />
    },
    {
      id: 'source',
      header: 'Source',
      cell: ({ row }) => <span className='text-muted-foreground text-xs'>{row.original.source ?? '-'}</span>
    },
    {
      id: 'flagged',
      header: 'Flagged',
      cell: ({ row }) =>
        row.original.flagged ? (
          <span className='inline-flex items-center gap-1'>
            <ShieldAlert className='size-4 text-red-600' aria-hidden />
            <StatusBadge status='FLAGGED' className='border-red-600/20 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400' />
          </span>
        ) : (
          <span className='text-muted-foreground'>-</span>
        )
    }
  ];
}
