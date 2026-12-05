import PageContainer from '@/components/layout/page-container';
import {
  CardTableSkeleton,
  ChartSkeleton,
  LoadingRegion,
  StatCardsSkeleton
} from '@/components/skeletons';

/**
 * Admin overview skeleton (admin/page.tsx shares this segment), also the fallback for /admin routes
 * without their own loading.tsx. KPI tiles, sales chart + top products, recent orders (mirrors OverviewView).
 */
export default function AdminLoading() {
  return (
    <PageContainer pageTitle='Overview' pageDescription='Sales, orders and resellers across all stores.'>
      <LoadingRegion label='Loading overview' className='flex flex-col gap-4'>
        <StatCardsSkeleton count={6} />
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
          <ChartSkeleton className='lg:col-span-2' />
          <CardTableSkeleton rows={5} cols={3} />
        </div>
        <CardTableSkeleton rows={5} cols={6} withAction />
      </LoadingRegion>
    </PageContainer>
  );
}
