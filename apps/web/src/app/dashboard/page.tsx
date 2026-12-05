import { CalendarDays, CircleCheck, Coins, PiggyBank, TrendingUp, Wallet } from "lucide-react";
import PageContainer from "@/components/layout/page-container";
import { getWallet, listOrders, salesByDay, salesSummary } from "@shop/core";
import { SalesChart } from "@/components/admin/SalesChart";
import { StatCard } from "@/components/admin/StatCard";
import { RecentOrders } from "@/components/dashboard/overview/recent-orders";
import { StoreUrlCard } from "@/components/dashboard/overview/store-url-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { money } from "@/lib/client/format";
import { getResellerContext } from "./_lib/reseller";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** /dashboard — reseller overview (§4.6). No top-up anywhere. */
export default async function DashboardOverviewPage({ searchParams }: Props) {
  const ctx = await getResellerContext();
  const sp = await searchParams;
  const live = sp.live === "1";
  const scope = { storeId: ctx.storeId };

  const [wallet, today, week, days, recentOrders] = await Promise.all([
    getWallet(ctx.storeId),
    salesSummary(scope, "today"),
    salesSummary(scope, "7d"),
    salesByDay(scope, 7),
    listOrders({ storeId: ctx.storeId, limit: 5 }),
  ]);

  return (
    <PageContainer pageTitle="Overview" pageDescription="Your store at a glance.">
      <div className="space-y-6">

        {live ? (
          <Alert>
            <CircleCheck />
            <AlertTitle>Your store is live</AlertTitle>
            <AlertDescription>
              <span>
                Your store is live at{" "}
                <a href={ctx.storeUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
                  {ctx.storeUrl}
                </a>
              </span>
            </AlertDescription>
          </Alert>
        ) : null}

        <StoreUrlCard storeUrl={ctx.storeUrl} status={ctx.store.status} />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Wallet (deposit)" value={money(wallet.depositBalance)} hint="Store deposit" icon={Wallet} />
          <StatCard label="Earnings" value={money(wallet.earningsBalance)} hint="Withdrawable profit" icon={PiggyBank} />
          <StatCard label="Today sales" value={money(today.revenue)} hint={`${today.orders} ${today.orders === 1 ? "order" : "orders"}`} icon={TrendingUp} />
          <StatCard label="Today profit" value={money(today.profit)} icon={Coins} />
          <StatCard label="7-day sales" value={money(week.revenue)} hint={`${week.orders} ${week.orders === 1 ? "order" : "orders"}`} icon={CalendarDays} />
          <StatCard label="7-day profit" value={money(week.profit)} icon={Coins} />
        </div>

        <SalesChart data={days} />

        <RecentOrders orders={recentOrders} />
      </div>
    </PageContainer>
  );
}
