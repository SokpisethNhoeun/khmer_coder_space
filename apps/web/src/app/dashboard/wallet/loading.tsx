import PageContainer from "@/components/layout/page-container";
import { CardSkeleton, LoadingRegion, TableSkeleton } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /dashboard/wallet: deposit + earnings cards, withdrawals and ledger tables (mirrors WalletView). */
export default function WalletLoading() {
  return (
    <PageContainer pageTitle="Wallet" pageDescription="Your deposit, earnings, withdrawals and ledger.">
      <LoadingRegion label="Loading wallet" className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton lines={0} withFooter />
          <CardSkeleton lines={0} withFooter />
        </div>
        <section className="flex flex-col gap-3">
          <Skeleton className="h-6 w-28" />
          <TableSkeleton rows={5} cols={6} withToolbar={false} />
        </section>
        <section className="flex flex-col gap-3">
          <Skeleton className="h-6 w-20" />
          <TableSkeleton rows={8} cols={5} withToolbar={false} />
        </section>
      </LoadingRegion>
    </PageContainer>
  );
}
