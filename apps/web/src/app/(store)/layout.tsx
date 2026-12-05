import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getCustomer, isStoreOpen } from "@shop/core";
import type { CustomerDTO } from "@shop/core";
import { StoreShell } from "@/components/store/StoreShell";
import { StoreUnavailable } from "@/components/store/StoreUnavailable";
import { getCustomerSession } from "@/lib/session";
import { getCurrentStore, getStoreBase } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getCurrentStore();
  const name = store?.name ?? "Store unavailable";
  return { title: { absolute: name, template: `%s | ${name}` }, description: store?.welcomeText ?? undefined };
}

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const store = await getCurrentStore();
  if (!store || !isStoreOpen(store)) return <StoreUnavailable name={store?.name} />;

  const [base, session] = await Promise.all([getStoreBase(), getCustomerSession(store)]);
  let customer: CustomerDTO | null = null;
  if (session) {
    try {
      customer = await getCustomer(store.id, session.customerId);
    } catch {
      customer = null;
    }
  }

  return (
    <StoreShell store={store} customer={customer} isMain={store.isMain} base={base}>
      {children}
    </StoreShell>
  );
}
