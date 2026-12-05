import { LoadingRegion, OrderListSkeleton } from "@/components/skeletons";

/** /orders: same container and title as the page, order table (md+) / cards (mobile). */
export default function OrdersLoading() {
  return (
    <LoadingRegion label="Loading orders" className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">My orders</h1>
      <OrderListSkeleton rows={5} />
    </LoadingRegion>
  );
}
