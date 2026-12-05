import { CenteredCardSkeleton, LoadingRegion, QrPanelSkeleton } from "@/components/skeletons";

/** /reseller/pending: deposit card with amount, QR, countdown and demo button (mirrors DepositPanel). */
export default function ResellerPendingLoading() {
  return (
    <LoadingRegion label="Loading deposit">
      <CenteredCardSkeleton>
        <QrPanelSkeleton qrSize="size-56" />
      </CenteredCardSkeleton>
    </LoadingRegion>
  );
}
