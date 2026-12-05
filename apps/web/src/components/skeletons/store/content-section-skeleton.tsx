import { Skeleton } from '@/components/ui/skeleton';
import { TextLinesSkeleton } from '../common/text-lines-skeleton';

/** One ContentSection: text-lg heading + muted paragraph lines. */
export function ContentSectionSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <section className='space-y-2'>
      <Skeleton className='h-6 w-40' />
      <TextLinesSkeleton lines={lines} />
    </section>
  );
}

/** ContactCard: icon + label + value in a bordered box. */
export function ContactCardSkeleton() {
  return (
    <div className='flex items-center gap-3 rounded-lg border p-4'>
      <Skeleton className='size-[18px] shrink-0 rounded-sm' />
      <div className='flex flex-1 flex-col gap-1.5'>
        <Skeleton className='h-4 w-32' />
        <Skeleton className='h-4 w-24' />
      </div>
    </div>
  );
}
