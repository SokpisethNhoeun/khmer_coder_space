import { ContactForm } from "@/components/admin/ContactForm";
import PageContainer from "@/components/layout/page-container";
import { getResellerContext } from "../_lib/reseller";

/** /dashboard/contact — Telegram/WhatsApp + phone shown in the store footer (§4.12). */
export default async function DashboardContactPage() {
  const ctx = await getResellerContext();
  const { store } = ctx;

  return (
    <PageContainer pageTitle="Contact" pageDescription="Shown in your store footer. Leave a field empty to hide it.">
      <div className="max-w-2xl space-y-6">
        {ctx.readOnly ? (
          <p className="text-muted-foreground text-sm">Your store is not active, so contact changes are disabled.</p>
        ) : null}
        <ContactForm
          endpoint="/api/reseller/contact"
          initial={{ contactTelegram: store.contactTelegram ?? "", contactPhone: store.contactPhone ?? "" }}
        />
      </div>
    </PageContainer>
  );
}
