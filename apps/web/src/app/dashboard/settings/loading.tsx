import { LoadingRegion } from "@/components/skeletons";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** /dashboard/settings: header + notifications card with one switch row. */
export default function SettingsLoading() {
  return (
    <LoadingRegion label="Loading settings" className="p-4 md:p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground text-sm">Notification preferences for your store.</p>
      </div>
      <Card className="shadow-none">
        <CardHeader className="gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton className="h-5 w-8 rounded-full" />
        </CardContent>
      </Card>
    </LoadingRegion>
  );
}
