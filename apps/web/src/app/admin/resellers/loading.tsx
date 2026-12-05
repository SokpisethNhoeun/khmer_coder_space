import PageContainer from '@/components/layout/page-container';
import { LoadingRegion, TableSkeleton } from '@/components/skeletons';

/** /admin/resellers: page header + DataTable placeholder (8 columns). */
export default function Loading() {
  return (
    <PageContainer pageTitle='Resellers' pageDescription='Reseller stores, balances and sales. Suspend or activate a store.'>
      <LoadingRegion label='Loading resellers' className='flex flex-1 flex-col'>
        <TableSkeleton rows={10} cols={8} filters={1} withAction={false} />
      </LoadingRegion>
    </PageContainer>
  );
}
