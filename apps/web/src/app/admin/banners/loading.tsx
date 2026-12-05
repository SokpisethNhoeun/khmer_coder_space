import PageContainer from '@/components/layout/page-container';
import { ListSkeleton, LoadingRegion } from '@/components/skeletons';
import { Skeleton } from '@/components/ui/skeleton';

/** /admin/banners: toolbar row + banner rows (same shape as BannerManager's own client skeleton). */
export default function AdminBannersLoading() {
  return (
    <PageContainer pageTitle='Banners' pageDescription='Main store slider'>
      <LoadingRegion label='Loading banners' className='flex flex-col gap-4'>
        <div className='flex items-center justify-between gap-2'>
          <Skeleton className='h-4 w-48' />
          <Skeleton className='h-7 w-28 rounded-lg' />
        </div>
        <ListSkeleton rows={3} />
      </LoadingRegion>
    </PageContainer>
  );
}
