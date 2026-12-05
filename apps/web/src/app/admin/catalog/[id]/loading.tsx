import { StaffPageSkeleton, TableSkeleton } from '@/components/skeletons';
import { Skeleton } from '@/components/ui/skeleton';

/** /admin/catalog/[id]: dynamic title + actions, game summary box, packages table (mirrors the page). */
export default function AdminGameLoading() {
  return (
    <StaffPageSkeleton withHeaderAction label='Loading game'>
      <div className='mb-6 flex flex-wrap items-center gap-4 rounded-lg border p-4'>
        <Skeleton className='size-16 rounded-lg' />
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
          <Skeleton className='h-5 w-40' />
          <Skeleton className='h-4 w-56 max-w-full' />
          <Skeleton className='h-3 w-32' />
        </div>
      </div>
      <div className='flex flex-1 flex-col'>
        <TableSkeleton rows={8} cols={5} withAction />
      </div>
    </StaffPageSkeleton>
  );
}
