import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentStore, storeHref } from "@/lib/store";
import { ContentPage } from "@/components/store/content/ContentPage";
import { ContentSection } from "@/components/store/content/ContentSection";
import { DemoNotice } from "@/components/store/content/DemoNotice";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Privacy" };
}

export default async function PrivacyPage() {
  const store = await getCurrentStore();
  if (!store) notFound();
  const name = store.name;
  const contactHref = await storeHref("/contact");

  return (
    <ContentPage title="Privacy" description={`What ${name} stores about you and why.`}>
      <ContentSection title="What we store">
        <p>Your name, email address, the player IDs you enter and your order history.</p>
      </ContentSection>
      <ContentSection title="What we do not store">
        <p>We never see or store card numbers or bank login details. Payments are made with KHQR in your banking app.</p>
        <DemoNotice />
      </ContentSection>
      <ContentSection title="Why we use it">
        <p>
          To log you in, deliver your top-ups, send order emails (such as codes and receipts) and answer your support
          questions, including through the AI assistant.
        </p>
      </ContentSection>
      <ContentSection title="Per-store accounts">
        <p>
          Your account belongs to {name} only. Other stores on the same platform do not see your account or your orders.
        </p>
      </ContentSection>
      <ContentSection title="Cookies">
        <p>We use a login cookie to keep you signed in. We do not use advertising cookies.</p>
      </ContentSection>
      <ContentSection title="Questions">
        <p>
          To ask about your data, reach us on the{" "}
          <Link href={contactHref} className="text-[var(--brand)] hover:underline">
            Contact
          </Link>{" "}
          page.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
