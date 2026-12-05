import PageContainer from '@/components/layout/page-container';
import { LoadingRegion, TableSkeleton } from '@/components/skeletons';

/** /admin/orders: page header + DataTable placeholder (10 columns). */
export default function Loading() {
  return (
    <PageContainer pageTitle='Orders' pageDescription='Latest 100 orders across all stores. Deliver, fail or refund.'>
      <LoadingRegion label='Loading orders' className='flex flex-1 flex-col'>
        <TableSkeleton rows={10} cols={10} filters={2} withAction={false} />
      </LoadingRegion>
    </PageContainer>
  );
}
