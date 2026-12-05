import { BannerManager } from "@/components/admin/BannerManager";
import PageContainer from "@/components/layout/page-container";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/banners — the reseller's own storefront banners (§4.12). */
export default async function DashboardBannersPage() {
  const ctx = await getResellerContext();

  return (
    <PageContainer pageTitle="Banners" pageDescription="Slides shown at the top of your store. Without banners, your store shows its logo or name.">
      <div className="space-y-6">
        {ctx.readOnly ? (
          <p className="text-muted-foreground text-sm">Your store is not active, so banner changes are disabled.</p>
        ) : null}
        <BannerManager endpoint="/api/reseller/banners" />
      </div>
    </PageContainer>
  );
}
