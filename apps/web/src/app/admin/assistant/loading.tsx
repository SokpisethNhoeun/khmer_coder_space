import PageContainer from '@/components/layout/page-container';
import { ChatSkeleton, LoadingRegion } from '@/components/skeletons';

/** /admin/assistant: chat panel placeholder. */
export default function AdminAssistantLoading() {
  return (
    <PageContainer pageTitle='AI assistant' pageDescription='Ask about sales, orders and resellers. Changes need your approval.'>
      <LoadingRegion label='Loading assistant' className='flex flex-1 flex-col'>
        <ChatSkeleton />
      </LoadingRegion>
    </PageContainer>
  );
}
