import PageContainer from "@/components/layout/page-container";
import { LoadingRegion, TableSkeleton } from "@/components/skeletons";

/** /dashboard/orders: search + status filter, orders DataTable. */
export default function OrdersLoading() {
  return (
    <PageContainer pageTitle="Orders" pageDescription="Orders placed in your store.">
      <LoadingRegion label="Loading orders" className="flex flex-1 flex-col">
        <TableSkeleton rows={10} cols={8} filters={1} />
      </LoadingRegion>
    </PageContainer>
  );
}
