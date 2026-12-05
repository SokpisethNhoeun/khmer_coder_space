import {
  CardSkeleton,
  CardTableSkeleton,
  ChartSkeleton,
  LoadingRegion,
  StatCardsSkeleton
} from "@/components/skeletons";

/**
 * Reseller overview skeleton (dashboard/page.tsx shares this segment), also the fallback for /dashboard
 * routes without their own loading.tsx. Unpadded like the real page (it does not use PageContainer).
 */
export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading overview" className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-muted-foreground text-sm">Your store at a glance.</p>
      </div>
      <CardSkeleton lines={1} />
      <StatCardsSkeleton count={6} />
      <ChartSkeleton />
      <CardTableSkeleton rows={5} cols={6} />
    </LoadingRegion>
  );
}
