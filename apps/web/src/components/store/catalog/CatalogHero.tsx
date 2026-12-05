"use client";
import type { BannerView } from "@shop/core/client";
import { BannerSlider } from "./BannerSlider";
import { BrandFallbackBanner } from "./BrandFallbackBanner";

export type CatalogStoreInfo = { name: string; logoUrl: string | null; isMain: boolean; welcomeText: string | null };

/** Banners → slider; none on a reseller store → logo / store-name card; none on the main store → nothing. */
export function CatalogHero({ banners, store }: { banners: BannerView[]; store: CatalogStoreInfo }) {
  if (banners.length > 0) return <BannerSlider banners={banners} />;
  if (store.isMain) return null;
  return <BrandFallbackBanner name={store.name} logoUrl={store.logoUrl} welcomeText={store.welcomeText} />;
}
