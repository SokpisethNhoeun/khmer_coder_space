import { redirect } from "next/navigation";
import { getDepositStatus, getEnv, getStaffUser, storeBaseUrl } from "@shop/core";
import { DepositPanel } from "@/components/dashboard/reseller/deposit-panel";
import { ResellerCard } from "@/components/dashboard/reseller/reseller-card";
import { requireResellerPage } from "@/lib/session";

export const metadata = { title: "Activate your store" };

/** /reseller/pending (§4.4 step 3): $5 deposit QR + Simulate scan + polling; ACTIVE → /dashboard?live=1. */
export default async function ResellerPendingPage() {
  const { userId, storeId } = await requireResellerPage();
  const user = await getStaffUser(userId);
  if (!user || !user.storeSlug) redirect("/staff/login?next=/dashboard");
  if (user.storeStatus === "ACTIVE") redirect("/dashboard?live=1");
  if (user.storeStatus !== "PENDING_PAYMENT") redirect("/dashboard");

  const status = await getDepositStatus(storeId);
  if (status.storeStatus === "ACTIVE") redirect("/dashboard?live=1");
  if (status.storeStatus !== "PENDING_PAYMENT") redirect("/dashboard");

  const storeUrl = storeBaseUrl(user.storeSlug, getEnv().PUBLIC_WEB_URL);

  return (
    <ResellerCard
      title="Activate your store"
      description="Pay the one-time deposit to put your store live. This page updates automatically."
    >
      <DepositPanel initial={status} storeUrl={storeUrl} />
    </ResellerCard>
  );
}
