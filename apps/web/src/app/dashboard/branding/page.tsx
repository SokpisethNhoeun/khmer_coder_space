import { BrandingForm } from "@/components/dashboard/branding/branding-form";
import { Card, CardContent } from "@/components/ui/card";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/branding — name, logo, primary color, welcome text (§4.6). */
export default async function DashboardBrandingPage() {
  const ctx = await getResellerContext();
  const { store } = ctx;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Branding</h1>
        <p className="text-muted-foreground text-sm">How your store looks to customers.</p>
      </div>
      <Card className="shadow-none">
        <CardContent>
          <BrandingForm
            initial={{
              name: store.name,
              logoUrl: store.logoUrl ?? "",
              primaryColor: store.primaryColor,
              welcomeText: store.welcomeText ?? "",
            }}
            slug={store.slug}
            storeUrl={ctx.storeUrl}
            readOnly={ctx.readOnly}
          />
        </CardContent>
      </Card>
    </div>
  );
}
