import type { TopProductRow } from '@shop/core/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { money } from '@/lib/client/format';

/** Top 5 products by delivered count in the last 7 days. */
export function TopProductsTable({ rows }: { rows: TopProductRow[] }) {
  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='text-base font-semibold'>Top products</CardTitle>
        <CardDescription>Last 7 days, delivered</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className='text-muted-foreground py-6 text-center text-sm'>No delivered orders yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className='text-right'>Sold</TableHead>
                <TableHead className='text-right'>Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.productName}>
                  <TableCell className='max-w-48 truncate' title={r.productName}>
                    {r.productName}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>{r.count}</TableCell>
                  <TableCell className='text-right tabular-nums'>{money(r.revenue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default TopProductsTable;
