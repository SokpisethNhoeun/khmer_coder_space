import type { BannerInput, BannerUpdateInput, BannerView } from "./types";
/** Banners of a store by sortOrder (activeOnly for the storefront). */
export async function listBanners(storeId: string, opts?: { activeOnly?: boolean }): Promise<BannerView[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Create a banner in storeId (max 10 per store → VALIDATION). */
export async function createBanner(storeId: string, input: BannerInput): Promise<BannerView> { throw new Error("NOT_IMPLEMENTED"); }
/** Update — the banner must belong to storeId (else NOT_FOUND). */
export async function updateBanner(storeId: string, id: string, input: BannerUpdateInput): Promise<BannerView> { throw new Error("NOT_IMPLEMENTED"); }
/** Delete — the banner must belong to storeId (else NOT_FOUND). */
export async function deleteBanner(storeId: string, id: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }

