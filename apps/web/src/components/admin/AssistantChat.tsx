'use client';

import { ChatPanel } from '@/components/chat/ChatPanel';
import type { StaffArea } from '@/types';

const CONFIG: Record<
  StaffArea,
  {
    chatEndpoint: string;
    actionBase: string;
    title: string;
    welcome: string;
    suggestions: { label: string; prompt: string }[];
  }
> = {
  admin: {
    chatEndpoint: '/api/admin/ai/chat',
    actionBase: '/api/admin/ai/actions',
    title: 'Admin AI assistant',
    welcome:
      'Ask about sales, orders, resellers or withdrawals. Changes (prices, products, store status, broadcasts) always wait for your approval.',
    suggestions: [
      { label: 'Sales today', prompt: 'Sales summary for today' },
      { label: 'Top products (7 days)', prompt: 'Top products in the last 7 days' },
      { label: 'Suspicious orders', prompt: 'Find suspicious orders' },
      { label: 'Pending withdrawals', prompt: 'List pending withdrawals' }
    ]
  },
  reseller: {
    chatEndpoint: '/api/reseller/ai/chat',
    actionBase: '/api/reseller/ai/actions',
    title: 'Store AI assistant',
    welcome:
      'Ask about your sales, wallet or prices. Price and branding changes always wait for your approval.',
    suggestions: [
      { label: 'Sales today', prompt: 'Sales summary for today' },
      { label: 'My wallet', prompt: 'Show my wallet summary' },
      { label: 'Top products (7 days)', prompt: 'Top products in the last 7 days' },
      { label: 'My prices', prompt: 'List my prices' }
    ]
  }
};

/** Staff AI assistant page body: ChatPanel (page variant) wired to the area's endpoints (§6). */
export function AssistantChat({ area }: { area: StaffArea }) {
  const c = CONFIG[area];
  return (
    <div className='flex min-h-[520px] flex-1 flex-col'>
      <ChatPanel
        variant='page'
        chatEndpoint={c.chatEndpoint}
        actionEndpoint={(id: string) => `${c.actionBase}/${encodeURIComponent(id)}`}
        title={c.title}
        welcome={c.welcome}
        suggestions={c.suggestions}
      />
    </div>
  );
}

export default AssistantChat;
