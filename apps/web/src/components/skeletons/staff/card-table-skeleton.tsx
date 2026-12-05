import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TableGridSkeleton } from '../common/table-skeleton';

type CardTableSkeletonProps = { rows?: number; cols?: number; withAction?: boolean; className?: string };

/** Titled card holding a plain table (overview "Recent orders" / "Top products"). */
export function CardTableSkeleton({ rows = 5, cols = 4, withAction = false, className }: CardTableSkeletonProps) {
  return (
    <Card className={cn('shadow-none', className)}>
      <CardHeader className='flex flex-row items-start justify-between gap-2'>
        <div className='flex flex-col gap-2'>
          <Skeleton className='h-5 w-32' />
          <Skeleton className='h-4 w-24' />
        </div>
        {withAction ? <Skeleton className='h-7 w-20 rounded-lg' /> : null}
      </CardHeader>
      <CardContent>
        <TableGridSkeleton rows={rows} cols={cols} />
      </CardContent>
    </Card>
  );
}
