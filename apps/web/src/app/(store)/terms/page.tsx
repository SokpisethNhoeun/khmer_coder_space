import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentStore, storeHref } from "@/lib/store";
import { ContentPage } from "@/components/store/content/ContentPage";
import { ContentSection } from "@/components/store/content/ContentSection";
import { DemoNotice } from "@/components/store/content/DemoNotice";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Terms" };
}

export default async function TermsPage() {
  const store = await getCurrentStore();
  if (!store) notFound();
  const name = store.name;
  const [contactHref, privacyHref] = await Promise.all([storeHref("/contact"), storeHref("/privacy")]);

  return (
    <ContentPage title="Terms" description={`The simple rules for using ${name}.`}>
      <ContentSection title="About this service">
        <p>
          {name} sells digital game top-ups and vouchers. You choose a game and a package, enter your player ID and pay.
        </p>
        <DemoNotice />
      </ContentSection>
      <ContentSection title="Your account">
        <p>
          Accounts belong to this store only. An account at {name} cannot be used to log in to other stores on the same
          platform. Keep your login details private.
        </p>
      </ContentSection>
      <ContentSection title="Orders and player IDs">
        <p>
          Check your player ID and server before paying. A top-up sent to the ID you entered cannot be moved to another
          account.
        </p>
      </ContentSection>
      <ContentSection title="Prices and payment">
        <p>Prices are shown in USD and may change. The price you see at checkout is the price you pay for that order.</p>
      </ContentSection>
      <ContentSection title="Failed orders and refunds">
        <p>
          If an order cannot be delivered, it is marked as failed and handled by the store. Ask us for help on the{" "}
          <Link href={contactHref} className="text-(--brand-text) hover:underline">
            Contact
          </Link>{" "}
          page.
        </p>
      </ContentSection>
      <ContentSection title="Fair use">
        <p>Do not misuse the store, try to break it or place orders with someone else&apos;s payment.</p>
      </ContentSection>
      <ContentSection title="Your data">
        <p>
          How we handle your data is described in the{" "}
          <Link href={privacyHref} className="text-(--brand-text) hover:underline">
            Privacy
          </Link>{" "}
          page.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
