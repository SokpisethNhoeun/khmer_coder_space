import PageContainer from "@/components/layout/page-container";
import { ChatSkeleton, LoadingRegion } from "@/components/skeletons";

/** /dashboard/assistant: chat panel placeholder. */
export default function AssistantLoading() {
  return (
    <PageContainer pageTitle="AI assistant" pageDescription="Ask about your sales, orders, wallet and prices.">
      <LoadingRegion label="Loading assistant" className="flex flex-1 flex-col">
        <ChatSkeleton />
      </LoadingRegion>
    </PageContainer>
  );
}
