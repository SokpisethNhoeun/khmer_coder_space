import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getOrderForCustomer, type OrderView, type PaymentView } from "@shop/core";
import { CheckoutView } from "@/components/store/checkout/CheckoutView";
import { getCustomerSession } from "@/lib/session";
import { getCurrentStore, storeHref } from "@/lib/store";

export const dynamic = "force-dynamic";

const Code = z.string().trim().min(1).max(40);

export default async function CheckoutPage({ params }: { params: Promise<{ code: string }> }) {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null; // (store)/layout.tsx shows "Store unavailable"

  const parsed = Code.safeParse((await params).code);
  if (!parsed.success) notFound();
  const code = parsed.data;

  const session = await getCustomerSession(store);
  if (!session) redirect(await storeHref(`/login?next=/checkout/${encodeURIComponent(code)}`));

  let order: OrderView;
  let payment: PaymentView | null;
  try {
    const found = await getOrderForCustomer(session.customerId, code);
    const { payment: p, ...rest } = found;
    order = rest;
    payment = p;
  } catch {
    notFound();
  }
  if (order.storeId !== store.id) notFound();

  return <CheckoutView order={order} payment={payment} />;
}
