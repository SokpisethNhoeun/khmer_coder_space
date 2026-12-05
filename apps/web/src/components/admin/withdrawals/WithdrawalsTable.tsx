'use client';

import { WITHDRAWAL_STATUSES, type WithdrawalStatusName, type WithdrawalView } from '@shop/core/client';
import { DataTable, type ColumnDef } from '@/components/admin/DataTable';
import { StatusBadge, statusLabel } from '@/components/admin/StatusBadge';
import { QueryParamSelect, type QueryParamOption } from '@/components/admin/orders/QueryParamSelect';
import { Badge } from '@/components/ui/badge';
import { formatDate, money } from '@/lib/client/format';
import { WithdrawalActions } from './WithdrawalActions';

const columns: ColumnDef<WithdrawalView>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Created',
    cell: ({ row }) => <span className='whitespace-nowrap'>{formatDate(row.original.createdAt)}</span>
  },
  {
    accessorKey: 'storeName',
    header: 'Store',
    cell: ({ row }) => (
      <div className='flex flex-col'>
        <span>{row.original.storeName}</span>
        <span className='text-muted-foreground text-xs'>{row.original.storeSlug}</span>
      </div>
    )
  },
  {
    id: 'source',
    header: 'Source',
    cell: ({ row }) =>
      row.original.source === 'DEPOSIT' ? (
        <Badge variant='secondary' title='Store-close deposit refund'>
          Deposit (store close)
        </Badge>
      ) : (
        <Badge variant='outline'>Earnings</Badge>
      )
  },
  {
    id: 'amount',
    header: 'Amount',
    cell: ({ row }) => <span className='font-medium'>{money(row.original.amount)}</span>
  },
  { accessorKey: 'method', header: 'Method' },
  {
    accessorKey: 'accountInfo',
    header: 'Account',
    cell: ({ row }) => <span className='font-mono text-xs'>{row.original.accountInfo}</span>
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />
  },
  {
    id: 'adminNote',
    header: 'Note',
    cell: ({ row }) => <span className='text-muted-foreground max-w-48 text-xs'>{row.original.adminNote ?? '-'}</span>
  },
  {
    id: 'processedAt',
    header: 'Processed',
    cell: ({ row }) => (
      <span className='text-muted-foreground whitespace-nowrap text-xs'>
        {row.original.processedAt ? formatDate(row.original.processedAt) : '-'}
      </span>
    )
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <WithdrawalActions withdrawal={row.original} />
  }
];

const STATUS_OPTIONS: QueryParamOption[] = WITHDRAWAL_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }));

type Props = { withdrawals: WithdrawalView[]; status: WithdrawalStatusName | null };

export function WithdrawalsTable({ withdrawals, status }: Props) {
  return (
    <DataTable
      columns={columns}
      data={withdrawals}
      searchKey='storeName'
      searchPlaceholder='Search store name...'
      toolbar={
        <QueryParamSelect
          name='status'
          value={status ?? ''}
          options={STATUS_OPTIONS}
          allLabel='All statuses'
          ariaLabel='Filter by withdrawal status'
        />
      }
    />
  );
}

export default WithdrawalsTable;
