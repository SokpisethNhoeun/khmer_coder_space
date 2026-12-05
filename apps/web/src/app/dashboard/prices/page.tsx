import { getResellerPrices } from "@shop/core";
import { PricesTable } from "@/components/dashboard/prices/prices-table";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/prices — set own selling prices within the allowed range (§4.1, §4.6). */
export default async function DashboardPricesPage() {
  const ctx = await getResellerContext();
  const rows = await getResellerPrices(ctx.storeId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Prices</h1>
        <p className="text-muted-foreground text-sm">
          Set your selling price for each package. Your profit is your price minus the base price.
        </p>
      </div>
      <PricesTable initialRows={rows} readOnly={ctx.readOnly} />
    </div>
  );
}
