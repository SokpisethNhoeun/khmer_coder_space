import { LoadingRegion, TableGridSkeleton } from "@/components/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** /dashboard/prices: header, search + Discard / Save toolbar, grouped prices table card (mirrors PricesTable). */
export default function PricesLoading() {
  return (
    <LoadingRegion label="Loading prices" className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Prices</h1>
        <p className="text-muted-foreground text-sm">Set your selling price for each package. Your profit is your price minus the base price.</p>
      </div>
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-full rounded-lg sm:max-w-xs" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-lg" />
            <Skeleton className="h-8 w-32 rounded-lg" />
          </div>
        </div>
        <Card className="py-0 shadow-none">
          <CardContent className="px-0">
            <TableGridSkeleton rows={10} cols={5} />
          </CardContent>
        </Card>
      </div>
    </LoadingRegion>
  );
}
