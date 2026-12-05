import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentStore } from "@/lib/store";
import { ContentPage } from "@/components/store/content/ContentPage";
import { ContentSection } from "@/components/store/content/ContentSection";
import { DemoNotice } from "@/components/store/content/DemoNotice";
import { HowItWorks } from "@/components/store/content/HowItWorks";
import { PaymentChips } from "@/components/store/content/PaymentChips";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "About" };
}

const DEFAULT_ABOUT =
  "Fast game top-ups for Mobile Legends, Free Fire, PUBG Mobile and more, delivered straight to your player ID.";

export default async function AboutPage() {
  const store = await getCurrentStore();
  if (!store) notFound();
  const intro = store.welcomeText?.trim() || DEFAULT_ABOUT;

  return (
    <ContentPage title={`About ${store.name}`}>
      <ContentSection title="Who we are">
        <p className="whitespace-pre-line">{intro}</p>
      </ContentSection>
      <ContentSection title="How it works">
        <HowItWorks />
      </ContentSection>
      <ContentSection title="Payment methods">
        <PaymentChips />
      </ContentSection>
      <DemoNotice />
    </ContentPage>
  );
}
