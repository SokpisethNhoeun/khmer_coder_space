import {
  BuyBarSkeleton,
  GameHeaderSkeleton,
  LoadingRegion,
  PackageListSkeleton,
  PlayerFieldsSkeleton
} from "@/components/skeletons";

/** /game/[slug]: header, package grid, player ID fields, desktop summary + mobile sticky buy bar (mirrors GameView). */
export default function GameLoading() {
  return (
    <LoadingRegion label="Loading game" className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-24 md:pb-0">
      <GameHeaderSkeleton />
      <PackageListSkeleton count={6} />
      <PlayerFieldsSkeleton fields={2} />
      <BuyBarSkeleton />
    </LoadingRegion>
  );
}
