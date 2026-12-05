import PageContainer from '@/components/layout/page-container';
import { LoadingRegion, TableSkeleton } from '@/components/skeletons';

/** /admin/withdrawals: page header + DataTable placeholder (10 columns). */
export default function Loading() {
  return (
    <PageContainer pageTitle='Withdrawals' pageDescription='Pending withdrawals first. Mark paid after sending the money, or reject with a note.'>
      <LoadingRegion label='Loading withdrawals' className='flex flex-1 flex-col'>
        <TableSkeleton rows={10} cols={10} filters={1} withAction={false} />
      </LoadingRegion>
    </PageContainer>
  );
}
