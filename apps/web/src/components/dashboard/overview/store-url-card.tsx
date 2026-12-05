import { ExternalLink, Store } from "lucide-react";
import type { StoreStatusName } from "@shop/core/client";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Public store link (plain <a>, leaves the dashboard) + store status. */
export function StoreUrlCard({ storeUrl, status }: { storeUrl: string; status: StoreStatusName }) {
  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Store className="size-4" />
            Your store
          </CardTitle>
          <CardDescription>Share this link with your customers.</CardDescription>
        </div>
        <StatusBadge status={status} />
      </CardHeader>
      <CardContent>
        <a
          href={storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary inline-flex items-center gap-1.5 text-sm break-all underline-offset-4 hover:underline"
        >
          {storeUrl}
          <ExternalLink className="size-4 shrink-0" />
        </a>
      </CardContent>
    </Card>
  );
}
