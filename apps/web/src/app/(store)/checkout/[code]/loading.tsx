import { ReceiptText } from "lucide-react";
import { LoadingRegion, QrPanelSkeleton, TextLinesSkeleton } from "@/components/skeletons";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

/** /checkout/[code]: title + "My orders" button, order card with QR panel and summary rows (mirrors CheckoutView). */
export default function CheckoutLoading() {
  return (
    <LoadingRegion label="Loading checkout" className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <div className="flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium text-muted-foreground">
          <ReceiptText className="size-4" />
          My orders
        </div>
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-44" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <QrPanelSkeleton qrSize="size-[220px]" />
          <Separator />
          <TextLinesSkeleton lines={5} />
        </CardContent>
      </Card>
    </LoadingRegion>
  );
}
