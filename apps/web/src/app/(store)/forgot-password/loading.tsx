import { CenteredCardSkeleton, LoadingRegion } from "@/components/skeletons";

/** /forgot-password: centered auth card (mirrors AuthCard). */
export default function ForgotPasswordLoading() {
  return (
    <LoadingRegion label="Loading" className="mx-auto flex w-full max-w-sm flex-col gap-4 py-8">
      <CenteredCardSkeleton fields={1} />
    </LoadingRegion>
  );
}
