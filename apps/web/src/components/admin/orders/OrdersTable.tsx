'use client';

import { ORDER_STATUSES, type OrderStatusName, type OrderView } from '@shop/core/client';
import { DataTable, type ColumnDef } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { ORDER_STATUS_LABEL, formatDate, money } from '@/lib/client/format';
import { OrderActions } from './OrderActions';
import { QueryParamSelect, type QueryParamOption } from './QueryParamSelect';

const columns: ColumnDef<OrderView>[] = [
  {
    accessorKey: 'code',
    header: 'Code',
    cell: ({ row }) => <span className='font-mono text-xs'>{row.original.code}</span>
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    cell: ({ row }) => <span className='whitespace-nowrap'>{formatDate(row.original.createdAt)}</span>
  },
  {
    id: 'store',
    header: 'Store',
    cell: ({ row }) => (
      <div className='flex flex-col'>
        <span>{row.original.storeName ?? '-'}</span>
        {row.original.storeSlug && <span className='text-muted-foreground text-xs'>{row.original.storeSlug}</span>}
      </div>
    )
  },
  {
    accessorKey: 'productName',
    header: 'Product',
    cell: ({ row }) => <span className='block max-w-56 min-w-40 whitespace-normal'>{row.original.productName}</span>
  },
  { accessorKey: 'playerDisplay', header: 'Player' },
  {
    id: 'sellPrice',
    header: 'Price',
    cell: ({ row }) => money(row.original.sellPrice)
  },
  {
    id: 'baseProfit',
    header: 'Base / profit',
    cell: ({ row }) => (
      <div className='flex flex-col text-xs'>
        <span>{row.original.basePrice ? money(row.original.basePrice) : '-'}</span>
        <span className='text-muted-foreground'>{row.original.profit ? money(row.original.profit) : '-'}</span>
      </div>
    )
  },
  {
    id: 'customer',
    header: 'Customer',
    cell: ({ row }) => row.original.customerLabel ?? '-'
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <div className='flex flex-col gap-1'>
        <StatusBadge status={row.original.status} />
        {row.original.failReason && (
          <span className='text-muted-foreground max-w-48 text-xs'>{row.original.failReason}</span>
        )}
        {row.original.deliveryCode && (
          <span className='text-muted-foreground font-mono text-xs'>{row.original.deliveryCode}</span>
        )}
      </div>
    )
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <OrderActions order={row.original} />
  }
];

const STATUS_OPTIONS: QueryParamOption[] = ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }));

type Props = {
  orders: OrderView[];
  status: OrderStatusName | null;
  store: string | null;
  stores: QueryParamOption[];
};

export function OrdersTable({ orders, status, store, stores }: Props) {
  return (
    <DataTable
      columns={columns}
      data={orders}
      searchKey='code'
      searchPlaceholder='Search order code...'
      toolbar={
        <>
          <QueryParamSelect
            name='status'
            value={status ?? ''}
            options={STATUS_OPTIONS}
            allLabel='All statuses'
            ariaLabel='Filter by status'
          />
          <QueryParamSelect
            name='store'
            value={store ?? ''}
            options={stores}
            allLabel='All stores'
            ariaLabel='Filter by store'
          />
        </>
      }
    />
  );
}

export default OrdersTable;
