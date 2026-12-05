import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const WIDTHS = ['w-full', 'w-11/12', 'w-4/5', 'w-2/3'];

/** A few muted text lines; the last one is shorter like a real paragraph. */
export function TextLinesSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i === lines - 1 && lines > 1 ? 'w-1/2' : WIDTHS[i % WIDTHS.length])} />
      ))}
    </div>
  );
}
