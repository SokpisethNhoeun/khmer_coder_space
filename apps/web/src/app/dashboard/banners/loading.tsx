import { ListSkeleton, LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /dashboard/banners: header + banner manager toolbar and rows. */
export default function BannersLoading() {
  return (
    <LoadingRegion label="Loading banners" className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Banners</h1>
        <p className="text-muted-foreground text-sm">Slides shown at the top of your store. Without banners, your store shows its logo or name.</p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-7 w-28 rounded-lg" />
        </div>
        <ListSkeleton rows={3} />
      </div>
    </LoadingRegion>
  );
}
