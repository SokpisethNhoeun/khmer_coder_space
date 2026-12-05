import { Skeleton } from '@/components/ui/skeleton';
import { FieldsSkeleton } from '../common/form-skeleton';

/** GameHeader: 80px square image + name + tagline + currency line. */
export function GameHeaderSkeleton() {
  return (
    <div className='flex items-center gap-4'>
      <Skeleton className='size-20 shrink-0 rounded-lg border' />
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <Skeleton className='h-8 w-48 max-w-full' />
        <Skeleton className='h-4 w-64 max-w-full' />
        <Skeleton className='h-4 w-28' />
      </div>
    </div>
  );
}

/** Section title (text-lg) used by the package and player-details sections. */
function SectionTitleSkeleton() {
  return <Skeleton className='h-6 w-36' />;
}

/** "Select package" grid: 2 / 3 columns of bordered cards with name + price. */
export function PackageListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <section className='flex flex-col gap-3'>
      <SectionTitleSkeleton />
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className='bg-background flex flex-col gap-2 rounded-lg border p-3'>
            <Skeleton className='h-4 w-3/4' />
            <Skeleton className='h-4 w-14' />
          </div>
        ))}
      </div>
    </section>
  );
}

/** "Player details" section: label + input pairs in a sm:grid-cols-2 grid. */
export function PlayerFieldsSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <section className='flex flex-col gap-3'>
      <SectionTitleSkeleton />
      <FieldsSkeleton fields={fields} columns={2} />
    </section>
  );
}

/** Desktop BuySummary card (md+) and the mobile sticky BuyBar (below md). */
export function BuyBarSkeleton() {
  return (
    <>
      <div className='hidden flex-col gap-3 rounded-lg border p-4 md:flex'>
        <div className='flex items-center justify-between gap-4'>
          <div className='flex flex-col gap-1.5'>
            <Skeleton className='h-4 w-28' />
            <Skeleton className='h-4 w-20' />
          </div>
          <Skeleton className='h-6 w-16' />
        </div>
        <Skeleton className='h-8 w-full rounded-lg' />
      </div>
      <div className='bg-background fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 md:hidden'>
        <div className='mx-auto flex max-w-3xl items-center gap-3'>
          <div className='flex flex-1 flex-col gap-1.5'>
            <Skeleton className='h-4 w-28' />
            <Skeleton className='h-5 w-14' />
          </div>
          <Skeleton className='h-8 w-24 rounded-lg' />
        </div>
      </div>
    </>
  );
}
