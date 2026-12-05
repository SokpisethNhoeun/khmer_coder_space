import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentStore, storeHref } from "@/lib/store";
import { ContentPage } from "@/components/store/content/ContentPage";
import { ContentSection } from "@/components/store/content/ContentSection";
import { ContactCard } from "@/components/store/content/ContactCard";
import { messengerHref, phoneHref } from "@/components/store/content/contact-links";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Contact" };
}

export default async function ContactPage() {
  const store = await getCurrentStore();
  if (!store) notFound();
  const telegram = store.contactTelegram?.trim() || null;
  const phone = store.contactPhone?.trim() || null;
  const ordersHref = await storeHref("/orders");

  return (
    <ContentPage title="Contact" description={`Get in touch with ${store.name}.`}>
      {telegram || phone ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {telegram ? (
            <ContactCard icon={Send} label="Telegram / WhatsApp" value={telegram} href={messengerHref(telegram)} />
          ) : null}
          {phone ? <ContactCard icon={Phone} label="Phone" value={phone} href={phoneHref(phone)} /> : null}
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border p-4">
          <p className="text-muted-foreground text-sm">No contact details yet.</p>
          <Button variant="outline" nativeButton={false} render={<Link href={ordersHref} />}>
            My orders
          </Button>
        </div>
      )}
      <ContentSection title="Help with an order">
        <p className="flex items-start gap-2">
          <Bot className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Our AI assistant can check your orders and answer questions. Tap the &quot;Ask AI&quot; button at the bottom
            right of the page.
          </span>
        </p>
      </ContentSection>
    </ContentPage>
  );
}
