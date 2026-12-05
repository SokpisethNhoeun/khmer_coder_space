import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const BAR_HEIGHTS = ['h-1/3', 'h-1/2', 'h-2/5', 'h-3/4', 'h-3/5', 'h-1/4', 'h-2/3'];

/** SalesChart placeholder: card header + h-64 plot area with a few bars. */
export function ChartSkeleton({ bars = 7, className }: { bars?: number; className?: string }) {
  return (
    <Card className={cn('shadow-none', className)}>
      <CardHeader className='gap-2'>
        <Skeleton className='h-5 w-20' />
        <Skeleton className='h-4 w-56 max-w-full' />
      </CardHeader>
      <CardContent>
        <div className='flex h-64 w-full items-end gap-3 border-b pb-1 pl-11'>
          {Array.from({ length: bars }, (_, i) => (
            <Skeleton key={i} className={cn('flex-1 rounded-b-none', BAR_HEIGHTS[i % BAR_HEIGHTS.length])} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
