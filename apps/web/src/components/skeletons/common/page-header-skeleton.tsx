import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type PageHeaderSkeletonProps = {
  withDescription?: boolean;
  /** Placeholder for header buttons on the right (e.g. "Edit game"). */
  withAction?: boolean;
  className?: string;
};

/** Title (text-2xl) + optional description line + optional right-side action. */
export function PageHeaderSkeleton({ withDescription = true, withAction = false, className }: PageHeaderSkeletonProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-3', className)}>
      <div className='flex min-w-0 flex-col gap-2'>
        <Skeleton className='h-8 w-48' />
        {withDescription ? <Skeleton className='h-4 w-72 max-w-full' /> : null}
      </div>
      {withAction ? <Skeleton className='h-8 w-28 rounded-lg' /> : null}
    </div>
  );
}
