import { ContactCardSkeleton, ContentSectionSkeleton, LoadingRegion } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /contact: title + description, two contact cards, help section (mirrors the ContentPage layout). */
export default function ContactLoading() {
  return (
    <LoadingRegion label="Loading contact" className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Contact</h1>
        <Skeleton className="h-4 w-56" />
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <ContactCardSkeleton />
        <ContactCardSkeleton />
      </div>
      <ContentSectionSkeleton lines={2} />
    </LoadingRegion>
  );
}
