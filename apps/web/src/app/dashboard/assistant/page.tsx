import PageContainer from "@/components/layout/page-container";
import { AssistantChat } from "@/components/admin/AssistantChat";
import { getResellerContext } from "../_lib/reseller";

export const metadata = { title: "AI assistant" };

export default async function DashboardAssistantPage() {
  await getResellerContext();
  return (
    <PageContainer pageTitle="AI assistant" pageDescription="Ask about your sales, orders, wallet and prices.">
      <AssistantChat area="reseller" />
    </PageContainer>
  );
}
