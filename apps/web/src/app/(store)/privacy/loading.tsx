import { ContentSectionSkeleton, LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /privacy: ContentPage frame, title + description, a few text sections. */
export default function PrivacyLoading() {
  return (
    <LoadingRegion label="Loading page" className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Privacy</h1>
        <Skeleton className="h-4 w-64" />
      </header>
      <ContentSectionSkeleton lines={2} />
      <ContentSectionSkeleton lines={3} />
      <ContentSectionSkeleton lines={2} />
    </LoadingRegion>
  );
}
