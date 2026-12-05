import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { AssistantChat } from '@/components/admin/AssistantChat';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AI assistant' };

export default async function AdminAssistantPage() {
  await requireAdminPage();
  return (
    <PageContainer pageTitle='AI assistant' pageDescription='Ask about sales, orders and resellers. Changes need your approval.'>
      <AssistantChat area='admin' />
    </PageContainer>
  );
}
