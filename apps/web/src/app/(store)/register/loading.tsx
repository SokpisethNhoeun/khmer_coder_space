import { CenteredCardSkeleton, LoadingRegion } from "@/components/skeletons";

/** /register: centered auth card (mirrors AuthCard). */
export default function RegisterLoading() {
  return (
    <LoadingRegion label="Loading" className="mx-auto flex w-full max-w-sm flex-col gap-4 py-8">
      <CenteredCardSkeleton fields={4} />
    </LoadingRegion>
  );
}
