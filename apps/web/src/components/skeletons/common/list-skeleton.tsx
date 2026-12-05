import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Stacked full-width rows (e.g. the banner manager list). Matches BannerManager's own client skeleton. */
export function ListSkeleton({ rows = 3, rowClassName, className }: { rows?: number; rowClassName?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('h-20 w-full rounded-lg', rowClassName)} />
      ))}
    </div>
  );
}
