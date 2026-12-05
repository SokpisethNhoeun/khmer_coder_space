import PageContainer from '@/components/layout/page-container';
import { LoadingRegion, TableSkeleton } from '@/components/skeletons';

/** /admin/catalog: page header + DataTable placeholder (8 columns). */
export default function Loading() {
  return (
    <PageContainer pageTitle='Catalog' pageDescription='Games and their packages. Deactivate instead of deleting.'>
      <LoadingRegion label='Loading catalog' className='flex flex-1 flex-col'>
        <TableSkeleton rows={10} cols={8} filters={0} withAction={true} />
      </LoadingRegion>
    </PageContainer>
  );
}
