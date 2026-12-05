import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Banner slider card (BannerFrame: min-h-40 / sm:min-h-48, text left, media right) + carousel dots. */
export function BannerSkeleton({ withDots = true, className }: { withDots?: boolean; className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className='bg-card flex min-h-40 items-center gap-4 rounded-lg border p-4 sm:min-h-48 sm:p-6'>
        <div className='min-w-0 flex-1 space-y-3'>
          <Skeleton className='h-6 w-1/2 sm:h-8' />
          <Skeleton className='h-4 w-3/4' />
          <Skeleton className='h-7 w-24 rounded-lg' />
        </div>
        <Skeleton className='h-32 w-2/5 max-w-xs shrink-0 rounded-lg sm:h-40' />
      </div>
      {withDots ? (
        <div className='flex justify-center gap-1.5'>
          <Skeleton className='h-2 w-4 rounded-full' />
          <Skeleton className='size-2 rounded-full' />
          <Skeleton className='size-2 rounded-full' />
        </div>
      ) : null}
    </div>
  );
}
