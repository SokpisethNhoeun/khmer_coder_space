import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listCustomerOrders } from "@shop/core";
import { getCurrentStore, storeHref } from "@/lib/store";
import { getCustomerSession } from "@/lib/session";
import { OrdersList } from "@/components/store/account/OrdersList";

export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  const session = await getCustomerSession(store);
  if (!session) redirect(await storeHref("/login?next=/orders"));
  const orders = await listCustomerOrders(session.customerId, 50);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">My orders</h1>
      <OrdersList orders={orders} />
    </div>
  );
}
