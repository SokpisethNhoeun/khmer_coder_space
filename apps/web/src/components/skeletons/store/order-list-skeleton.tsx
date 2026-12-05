import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TableGridSkeleton } from '../common/table-skeleton';

/** Customer order history: bordered table on md+, compact cards on mobile (mirrors OrdersList). */
export function OrderListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <>
      <div className='hidden rounded-lg border md:block'>
        <TableGridSkeleton rows={rows} cols={5} />
      </div>
      <div className='space-y-3 md:hidden'>
        {Array.from({ length: rows }, (_, i) => (
          <Card key={i} size='sm'>
            <CardContent className='space-y-2'>
              <div className='flex items-center justify-between gap-2'>
                <Skeleton className='h-4 w-28' />
                <Skeleton className='h-5 w-16 rounded-full' />
              </div>
              <div className='space-y-1.5'>
                <Skeleton className='h-4 w-40' />
                <Skeleton className='h-3 w-24' />
              </div>
              <div className='flex items-center justify-between gap-2'>
                <Skeleton className='h-3 w-32' />
                <Skeleton className='h-7 w-20 rounded-lg' />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
