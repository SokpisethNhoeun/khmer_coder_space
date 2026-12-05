import { getResellerPrices } from "@shop/core";
import PageContainer from "@/components/layout/page-container";
import { PricesTable } from "@/components/dashboard/prices/prices-table";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/prices — set own selling prices within the allowed range (§4.1, §4.6). */
export default async function DashboardPricesPage() {
  const ctx = await getResellerContext();
  const rows = await getResellerPrices(ctx.storeId);

  return (
    <PageContainer pageTitle="Prices" pageDescription="Set your selling price for each package. Your profit is your price minus the base price.">
      <div className="space-y-6">
        <PricesTable initialRows={rows} readOnly={ctx.readOnly} />
      </div>
    </PageContainer>
  );
}
