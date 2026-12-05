import { notFound, redirect } from "next/navigation";
import { getCustomer } from "@shop/core";
import { ResellerCard } from "@/components/dashboard/reseller/reseller-card";
import { ResellerUpgradeForm } from "@/components/dashboard/reseller/reseller-upgrade-form";
import { getCustomerSession, requireMainHost } from "@/lib/session";
import { getCurrentStore } from "@/lib/store";
import { hasResellerSession, publicOrigin } from "../_lib/google-signup";

export const metadata = { title: "Become a reseller" };

const LOGIN = "/login?next=/reseller/upgrade";

/** /reseller/upgrade (§4.13): main-store customer (cid_main) → reseller. Main host only. */
export default async function ResellerUpgradePage() {
  try {
    await requireMainHost();
  } catch {
    notFound();
  }
  const store = await getCurrentStore();
  if (!store || !store.isMain) notFound();

  if (await hasResellerSession()) redirect("/dashboard");

  const session = await getCustomerSession(store);
  if (!session) redirect(LOGIN);
  const customer = await getCustomer(store.id, session.customerId);
  if (!customer || !customer.email) redirect(LOGIN);

  // Prefill with the current name only; an empty name stays empty so the customer types one (validated client + server).
  const name = customer.name?.trim() ?? "";

  return (
    <ResellerCard
      title="Become a reseller"
      description="Open your own game top-up store. Your customer account stays as it is."
      footer={
        <a href="/" className="underline underline-offset-4">
          Back to the store
        </a>
      }
    >
      <ResellerUpgradeForm origin={publicOrigin()} name={name} email={customer.email} hasGoogle={customer.hasGoogle} />
    </ResellerCard>
  );
}
