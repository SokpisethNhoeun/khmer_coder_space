import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

type TableGridSkeletonProps = { rows?: number; cols?: number; className?: string };

/** Bare header + rows grid (no border); used inside cards and by TableSkeleton. */
export function TableGridSkeleton({ rows = 5, cols = 4, className }: TableGridSkeletonProps) {
  return (
    <Table className={className}>
      <TableHeader>
        <TableRow className='hover:bg-transparent'>
          {Array.from({ length: cols }, (_, j) => (
            <TableHead key={j}>
              <Skeleton className='h-4 w-16' />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }, (_, i) => (
          <TableRow key={i} className='hover:bg-transparent'>
            {Array.from({ length: cols }, (_, j) => (
              <TableCell key={j}>
                <Skeleton className={cn('h-4', j === 0 ? 'w-24' : 'w-full max-w-32')} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

type TableSkeletonProps = TableGridSkeletonProps & {
  /** Search box (+ `filters` extra controls) above the table, like the admin DataTable toolbar. */
  withToolbar?: boolean;
  filters?: number;
  /** A primary button pushed to the right of the toolbar (e.g. "Add game"). */
  withAction?: boolean;
  withPagination?: boolean;
  /** Match DataTable's min-h-[420px] flex-1 frame (page-level tables). */
  fill?: boolean;
};

/** Mirrors components/admin/DataTable: toolbar, bordered table, pagination row. */
export function TableSkeleton({
  rows = 10,
  cols = 5,
  withToolbar = true,
  filters = 0,
  withAction = false,
  withPagination = true,
  fill = true,
  className
}: TableSkeletonProps) {
  return (
    <div className={cn('flex flex-col space-y-4', fill && 'min-h-[420px] flex-1', className)}>
      {withToolbar ? (
        <div className='flex flex-wrap items-center gap-2'>
          <Skeleton className='h-8 w-full max-w-xs rounded-lg' />
          {Array.from({ length: filters }, (_, i) => (
            <Skeleton key={i} className='h-8 w-36 rounded-lg' />
          ))}
          {withAction ? <Skeleton className='ml-auto h-7 w-24 rounded-lg' /> : null}
        </div>
      ) : null}
      <div className={cn('overflow-hidden rounded-lg border', fill && 'flex-1')}>
        <TableGridSkeleton rows={rows} cols={cols} />
      </div>
      {withPagination ? (
        <div className='flex items-center justify-between gap-4'>
          <Skeleton className='h-4 w-32' />
          <div className='flex items-center gap-2'>
            <Skeleton className='h-8 w-20 rounded-lg' />
            <Skeleton className='size-8 rounded-lg' />
            <Skeleton className='size-8 rounded-lg' />
          </div>
        </div>
      ) : null}
    </div>
  );
}
