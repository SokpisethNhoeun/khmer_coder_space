import { FieldsSkeleton, LoadingRegion } from "@/components/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** /dashboard/branding: header + branding form card (subdomain, name, logo, color, welcome text). */
export default function BrandingLoading() {
  return (
    <LoadingRegion label="Loading branding" className="p-4 md:p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Branding</h1>
        <p className="text-muted-foreground text-sm">How your store looks to customers.</p>
      </div>
      <Card className="shadow-none">
        <CardContent className="flex flex-col gap-6">
          <FieldsSkeleton fields={5} tallIndex={4} withHints className="gap-6" />
          <Skeleton className="h-8 w-36 rounded-lg" />
        </CardContent>
      </Card>
    </LoadingRegion>
  );
}
