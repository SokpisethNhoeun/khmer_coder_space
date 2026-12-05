import { CenteredCardSkeleton, LoadingRegion } from "@/components/skeletons";

/** /login: centered auth card (mirrors AuthCard). */
export default function LoginLoading() {
  return (
    <LoadingRegion label="Loading" className="mx-auto flex w-full max-w-sm flex-col gap-4 py-8">
      <CenteredCardSkeleton fields={3} />
    </LoadingRegion>
  );
}
