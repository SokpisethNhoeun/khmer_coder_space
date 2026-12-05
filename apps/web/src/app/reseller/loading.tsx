import { CenteredCardSkeleton, LoadingRegion } from "@/components/skeletons";

/** Fallback for /reseller/** (register, verify, upgrade): centered form card inside the reseller layout. */
export default function ResellerLoading() {
  return (
    <LoadingRegion label="Loading">
      <CenteredCardSkeleton fields={4} />
    </LoadingRegion>
  );
}
