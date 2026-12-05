import {
  BannerSkeleton,
  CategoryChipsSkeleton,
  GameGridSkeleton,
  LoadingRegion
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Store home (catalog) skeleton, also the fallback for (store) routes without their own loading.tsx.
 * Renders inside StoreShell's <main>, so no sidebar / top bar here.
 */
export default function StoreLoading() {
  return (
    <LoadingRegion label="Loading store" className="space-y-6">
      <BannerSkeleton />
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-7 w-40" />
          <CategoryChipsSkeleton />
        </div>
        <GameGridSkeleton count={10} />
      </section>
    </LoadingRegion>
  );
}
