import { SalesChart } from '@/components/admin/SalesChart';
import type { OverviewData } from './load-overview';
import { OverviewStats } from './OverviewStats';
import { RecentOrdersTable } from './RecentOrdersTable';
import { TopProductsTable } from './TopProductsTable';

/** Admin overview body: KPI tiles, one sales chart, top products, recent orders. */
export function OverviewView({ data }: { data: OverviewData }) {
  return (
    <div className='flex flex-col gap-4'>
      <OverviewStats data={data} />
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
        <div className='lg:col-span-2'>
          <SalesChart data={data.byDay} title='Sales' description='Last 14 days, delivered orders (USD)' />
        </div>
        <TopProductsTable rows={data.topProducts} />
      </div>
      <RecentOrdersTable orders={data.recentOrders} />
    </div>
  );
}

export default OverviewView;
