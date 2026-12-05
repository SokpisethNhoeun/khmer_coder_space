import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** One KPI tile, same paddings as components/admin/StatCard. */
export function StatCardSkeleton() {
  return (
    <Card className='gap-2 py-4 shadow-none'>
      <CardHeader className='flex flex-row items-center justify-between gap-2 px-4'>
        <Skeleton className='h-4 w-28' />
        <Skeleton className='size-4 rounded-sm' />
      </CardHeader>
      <CardContent className='px-4'>
        <Skeleton className='h-8 w-24' />
        <Skeleton className='mt-1 h-3 w-20' />
      </CardContent>
    </Card>
  );
}

/** KPI grid: 1 / 2 / 3 columns like the admin and reseller overviews. */
export function StatCardsSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}
