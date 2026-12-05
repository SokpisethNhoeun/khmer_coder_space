import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount } from "@shop/core";
import { getCurrentStore, storeHref } from "@/lib/store";
import { getCustomerSession } from "@/lib/session";
import { AccountPanel } from "@/components/store/account/AccountPanel";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  const session = await getCustomerSession(store);
  if (!session) redirect(await storeHref("/login?next=/account"));
  const account = await getAccount(session.customerId);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">Account</h1>
      <AccountPanel account={account} isMain={store.slug === "main"} />
    </div>
  );
}
