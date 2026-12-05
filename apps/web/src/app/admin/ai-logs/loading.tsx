import PageContainer from '@/components/layout/page-container';
import { LoadingRegion, TableSkeleton } from '@/components/skeletons';

/** /admin/ai-logs: page header + DataTable placeholder (7 columns). */
export default function Loading() {
  return (
    <PageContainer pageTitle='AI logs' pageDescription='Last 100 AI assistant messages. Flagged = possible prompt injection.'>
      <LoadingRegion label='Loading AI logs' className='flex flex-1 flex-col'>
        <TableSkeleton rows={10} cols={7} filters={1} withAction={false} />
      </LoadingRegion>
    </PageContainer>
  );
}
