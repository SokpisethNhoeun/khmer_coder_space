import { ContentSectionSkeleton, LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /about: ContentPage frame with a dynamic title ("About <store>") and three sections. */
export default function AboutLoading() {
  return (
    <LoadingRegion label="Loading page" className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <Skeleton className="h-8 w-56" />
      <ContentSectionSkeleton lines={2} />
      <ContentSectionSkeleton lines={4} />
      <ContentSectionSkeleton lines={1} />
    </LoadingRegion>
  );
}
