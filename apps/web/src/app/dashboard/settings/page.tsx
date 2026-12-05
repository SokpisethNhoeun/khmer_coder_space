import { NotifySetting } from "@/components/dashboard/settings/notify-setting";
import PageContainer from "@/components/layout/page-container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/settings — notification preferences (§4.6). */
export default async function DashboardSettingsPage() {
  const ctx = await getResellerContext();

  return (
    <PageContainer pageTitle="Settings" pageDescription="Notification preferences for your store.">
      <div className="max-w-2xl space-y-6">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Notifications</CardTitle>
            <CardDescription>Emails go to {ctx.user.email}.</CardDescription>
          </CardHeader>
          <CardContent>
            <NotifySetting initial={ctx.store.notifyEachSale} readOnly={ctx.readOnly} />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
