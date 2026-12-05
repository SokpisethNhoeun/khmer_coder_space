import type { OrderView } from '@shop/core/client';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, money } from '@/lib/client/format';

/** Latest orders across all stores. */
export function RecentOrdersTable({ orders }: { orders: OrderView[] }) {
  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='text-base font-semibold'>Recent orders</CardTitle>
        <CardDescription>All stores</CardDescription>
        <CardAction>
          <Button variant='outline' size='sm' nativeButton={false} render={<a href='/admin/orders' />}>
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className='text-muted-foreground py-6 text-center text-sm'>No orders yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className='text-right'>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className='font-mono text-xs'>{o.code}</TableCell>
                  <TableCell>{o.storeName ?? o.storeSlug ?? '-'}</TableCell>
                  <TableCell className='max-w-48 truncate' title={o.productName}>
                    {o.productName}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>{money(o.sellPrice)}</TableCell>
                  <TableCell>
                    <StatusBadge status={o.status} />
                  </TableCell>
                  <TableCell className='text-muted-foreground whitespace-nowrap'>{formatDate(o.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default RecentOrdersTable;
