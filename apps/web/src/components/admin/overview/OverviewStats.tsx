import { Clock, DollarSign, ReceiptText, Store, TrendingUp, Wallet } from 'lucide-react';
import { StatCard } from '@/components/admin/StatCard';
import { money } from '@/lib/client/format';
import type { OverviewData } from './load-overview';

/** Six KPI tiles for the admin overview. */
export function OverviewStats({ data }: { data: OverviewData }) {
  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      <StatCard label='Revenue today' value={money(data.today.revenue)} hint='Delivered orders' icon={DollarSign} />
      <StatCard label='Orders today' value={data.today.orders} hint='All statuses' icon={ReceiptText} />
      <StatCard label='Revenue (7 days)' value={money(data.week.revenue)} hint={`${data.week.orders} ${data.week.orders === 1 ? 'order' : 'orders'}`} icon={TrendingUp} />
      <StatCard label='Reseller profit (7 days)' value={money(data.week.profit)} hint='Earned by resellers' icon={Wallet} />
      <StatCard label='Active resellers' value={data.activeResellers} hint={<a href='/admin/resellers' className='hover:text-foreground underline-offset-4 hover:underline'>View resellers</a>} icon={Store} />
      <StatCard
        label='Pending withdrawals'
        value={data.pendingWithdrawals}
        hint={<a href='/admin/withdrawals' className='hover:text-foreground underline-offset-4 hover:underline'>Review withdrawals</a>}
        icon={Clock}
      />
    </div>
  );
}

export default OverviewStats;
