import { BannerManager } from "@/components/admin/BannerManager";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/banners — the reseller's own storefront banners (§4.12). */
export default async function DashboardBannersPage() {
  const ctx = await getResellerContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Banners</h1>
        <p className="text-muted-foreground text-sm">
          Slides shown at the top of your store. Without banners, your store shows its logo or name.
        </p>
      </div>
      {ctx.readOnly ? (
        <p className="text-muted-foreground text-sm">Your store is not active, so banner changes are disabled.</p>
      ) : null}
      <BannerManager endpoint="/api/reseller/banners" />
    </div>
  );
}
