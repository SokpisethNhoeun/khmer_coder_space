import { listOrders, ORDER_STATUSES, type OrderStatusName } from "@shop/core";
import { z } from "zod";
import PageContainer from "@/components/layout/page-container";
import { OrdersView } from "@/components/dashboard/orders/orders-view";
import { getResellerContext } from "../_lib/reseller";

export const metadata = { title: "Orders" };

const OrdersSearch = z.object({ status: z.enum(ORDER_STATUSES).optional().catch(undefined) });

export default async function DashboardOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await getResellerContext();
  const sp = await searchParams;
  const raw = typeof sp.status === "string" ? sp.status : undefined;
  const status: OrderStatusName | undefined = OrdersSearch.parse({ status: raw }).status;
  const orders = await listOrders({ storeId: ctx.storeId, status, limit: 100 });

  return (
    <PageContainer pageTitle="Orders" pageDescription="Orders placed in your store.">
      <OrdersView orders={orders} status={status ?? null} />
    </PageContainer>
  );
}
