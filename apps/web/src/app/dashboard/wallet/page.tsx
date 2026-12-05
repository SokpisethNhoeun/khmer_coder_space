import { getSettings, getWallet, listWithdrawals } from "@shop/core";
import PageContainer from "@/components/layout/page-container";
import { WalletView } from "@/components/dashboard/wallet/wallet-view";
import { getResellerContext } from "../_lib/reseller";

export const metadata = { title: "Wallet" };

export default async function DashboardWalletPage() {
  const ctx = await getResellerContext();
  const [wallet, withdrawals, settings] = await Promise.all([
    getWallet(ctx.storeId),
    listWithdrawals({ storeId: ctx.storeId }),
    getSettings(),
  ]);

  return (
    <PageContainer pageTitle="Wallet" pageDescription="Your deposit, earnings, withdrawals and ledger.">
      <WalletView
        wallet={wallet}
        withdrawals={withdrawals}
        minWithdrawal={settings.minWithdrawal}
        storeSlug={ctx.store.slug}
        storeStatus={ctx.store.status}
      />
    </PageContainer>
  );
}
