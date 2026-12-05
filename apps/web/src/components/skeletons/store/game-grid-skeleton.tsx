import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** One GameTile: square image (rounded-lg, 1px border) + name + tagline. */
export function GameTileSkeleton() {
  return (
    <div className='min-w-0 space-y-2'>
      <Skeleton className='aspect-square w-full rounded-lg border' />
      <div className='space-y-1.5'>
        <Skeleton className='h-4 w-3/4' />
        <Skeleton className='h-3 w-1/2' />
      </div>
    </div>
  );
}

/** Same 2 / 3 / 5 column grid as components/store/catalog/GameGrid. */
export function GameGridSkeleton({ count = 10, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5', className)}>
      {Array.from({ length: count }, (_, i) => (
        <GameTileSkeleton key={i} />
      ))}
    </div>
  );
}
