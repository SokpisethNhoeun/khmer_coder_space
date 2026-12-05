import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { LoadingRegion } from '../common/loading-region';
import { PageHeaderSkeleton } from '../common/page-header-skeleton';

type StaffPageSkeletonProps = {
  /** Padded like PageContainer (p-4 md:p-6). The reseller pages that skip PageContainer render unpadded. */
  padded?: boolean;
  withHeaderAction?: boolean;
  label?: string;
  className?: string;
  children: ReactNode;
};

/** Staff route skeleton frame for pages whose title is dynamic or that do not use PageContainer. */
export function StaffPageSkeleton({
  padded = true,
  withHeaderAction = false,
  label = 'Loading page',
  className,
  children
}: StaffPageSkeletonProps) {
  return (
    <LoadingRegion label={label} className={cn('flex min-w-0 flex-1 flex-col', padded && 'p-4 md:p-6', className)}>
      <PageHeaderSkeleton withAction={withHeaderAction} className='mb-6' />
      {children}
    </LoadingRegion>
  );
}
