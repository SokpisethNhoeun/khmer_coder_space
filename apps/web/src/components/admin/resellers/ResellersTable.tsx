'use client';

import { STORE_STATUSES, type ResellerRow, type StoreStatusName } from '@shop/core/client';
import { DataTable, type ColumnDef } from '@/components/admin/DataTable';
import { StatusBadge, statusLabel } from '@/components/admin/StatusBadge';
import { QueryParamSelect, type QueryParamOption } from '@/components/admin/orders/QueryParamSelect';
import { formatDate, money } from '@/lib/client/format';
import { ResellerActions } from './ResellerActions';

const columns: ColumnDef<ResellerRow>[] = [
  {
    accessorKey: 'storeName',
    header: 'Store',
    cell: ({ row }) => (
      <div className='flex flex-col'>
        <span className='font-medium'>{row.original.storeName}</span>
        <span className='text-muted-foreground text-xs'>{row.original.slug}</span>
      </div>
    )
  },
  {
    id: 'owner',
    header: 'Owner',
    cell: ({ row }) => (
      <div className='flex flex-col text-xs'>
        <span className='text-sm'>{row.original.ownerName}</span>
        <span className='text-muted-foreground'>{row.original.ownerEmail}</span>
        {row.original.ownerPhone && <span className='text-muted-foreground'>{row.original.ownerPhone}</span>}
      </div>
    )
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />
  },
  {
    id: 'balances',
    header: 'Deposit / earnings',
    cell: ({ row }) => (
      <div className='flex flex-col text-xs'>
        <span>{money(row.original.depositBalance)}</span>
        <span className='text-muted-foreground'>{money(row.original.earningsBalance)}</span>
      </div>
    )
  },
  { accessorKey: 'deliveredOrders', header: 'Delivered' },
  {
    id: 'salesTotal',
    header: 'Sales',
    cell: ({ row }) => money(row.original.salesTotal)
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    cell: ({ row }) => <span className='whitespace-nowrap'>{formatDate(row.original.createdAt)}</span>
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <ResellerActions reseller={row.original} />
  }
];

const STATUS_OPTIONS: QueryParamOption[] = STORE_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }));

export function ResellersTable({ resellers, status }: { resellers: ResellerRow[]; status: StoreStatusName | null }) {
  return (
    <DataTable
      columns={columns}
      data={resellers}
      searchKey='storeName'
      searchPlaceholder='Search store name...'
      toolbar={
        <QueryParamSelect
          name='status'
          value={status ?? ''}
          options={STATUS_OPTIONS}
          allLabel='All statuses'
          ariaLabel='Filter by store status'
        />
      }
    />
  );
}

export default ResellersTable;
