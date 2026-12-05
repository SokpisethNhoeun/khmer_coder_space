import { Skeleton } from '@/components/ui/skeleton';

const CHIP_WIDTHS = ['w-16', 'w-14', 'w-10', 'w-18'];

/** Popular / Mobile / PC / Vouchers chips (Button size sm = h-7). */
export function CategoryChipsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className='flex flex-wrap gap-2'>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`h-7 rounded-lg ${CHIP_WIDTHS[i % CHIP_WIDTHS.length]}`} />
      ))}
    </div>
  );
}
