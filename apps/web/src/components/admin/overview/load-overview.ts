import {
  listOrders,
  listResellers,
  listWithdrawals,
  salesByDay,
  salesSummary,
  topProducts
} from '@shop/core';
import type { OrderView, SalesDayRow, SalesSummary, TopProductRow } from '@shop/core/client';

export type OverviewData = {
  today: SalesSummary;
  week: SalesSummary;
  byDay: SalesDayRow[];
  topProducts: TopProductRow[];
  recentOrders: OrderView[];
  pendingWithdrawals: number;
  activeResellers: number;
};

/** Admin overview (§4.7): platform-wide KPIs, 14-day sales, top products, recent orders. Shared by the page and GET /api/admin/overview. */
export async function loadOverview(): Promise<OverviewData> {
  const [today, week, byDay, top, recentOrders, pending, resellers] = await Promise.all([
    salesSummary({}, 'today'),
    salesSummary({}, '7d'),
    salesByDay({}, 14),
    topProducts({}, '7d', 5),
    listOrders({ limit: 8 }),
    listWithdrawals({ status: 'PENDING' }),
    listResellers()
  ]);
  return {
    today,
    week,
    byDay,
    topProducts: top,
    recentOrders,
    pendingWithdrawals: pending.length,
    activeResellers: resellers.filter((r) => r.status === 'ACTIVE').length
  };
}
