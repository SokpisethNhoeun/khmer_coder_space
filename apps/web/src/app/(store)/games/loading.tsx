import { CategoryChipsSkeleton, GameGridSkeleton, LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /games: title, search box + chips row, game grid (mirrors GamesBrowser). */
export default function GamesLoading() {
  return (
    <LoadingRegion label="Loading games" className="space-y-6">
      <h1 className="text-2xl font-semibold">Games</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-8 w-full max-w-md rounded-lg" />
        <CategoryChipsSkeleton />
      </div>
      <GameGridSkeleton count={15} />
    </LoadingRegion>
  );
}
