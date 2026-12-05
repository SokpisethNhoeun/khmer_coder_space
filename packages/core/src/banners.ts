import { prisma } from "@shop/db";
import type { Prisma } from "@shop/db";
import { z } from "zod";
import { AppError } from "./errors";
import { toBannerView } from "./internal";
import { BannerInput as BannerInputSchema, BannerUpdateInput as BannerUpdateInputSchema } from "./types";
import type { BannerInput, BannerUpdateInput, BannerView } from "./types";

const MAX_BANNERS_PER_STORE = 10;

function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const r = schema.safeParse(input);
  if (!r.success) throw new AppError("VALIDATION", r.error.issues[0]?.message ?? "Invalid input", 400);
  return r.data;
}

/** Optional text: "" → null. */
function emptyToNull(v: string | undefined): string | null {
  return v && v.length > 0 ? v : null;
}

/** Banners of a store by sortOrder (activeOnly for the storefront). */
export async function listBanners(storeId: string, opts?: { activeOnly?: boolean }): Promise<BannerView[]> {
  const where: Prisma.BannerWhereInput = { storeId };
  if (opts?.activeOnly) where.active = true;
  const rows = await prisma.banner.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return rows.map(toBannerView);
}

/** Create a banner in storeId (max 10 per store → VALIDATION). */
export async function createBanner(storeId: string, input: BannerInput): Promise<BannerView> {
  const data = parseOrThrow(BannerInputSchema, input);
  const count = await prisma.banner.count({ where: { storeId } });
  if (count >= MAX_BANNERS_PER_STORE) {
    throw new AppError("VALIDATION", `A store can have at most ${MAX_BANNERS_PER_STORE} banners`, 400);
  }
  const b = await prisma.banner.create({
    data: {
      storeId,
      title: data.title,
      subtitle: emptyToNull(data.subtitle),
      imageUrl: data.imageUrl,
      linkUrl: emptyToNull(data.linkUrl),
      buttonText: emptyToNull(data.buttonText),
      sortOrder: data.sortOrder,
      active: data.active,
    },
  });
  return toBannerView(b);
}

/** Update — the banner must belong to storeId (else NOT_FOUND). */
export async function updateBanner(storeId: string, id: string, input: BannerUpdateInput): Promise<BannerView> {
  const data = parseOrThrow(BannerUpdateInputSchema, input);
  const update: Prisma.BannerUpdateManyMutationInput = {};
  if (data.title !== undefined) update.title = data.title;
  if (data.subtitle !== undefined) update.subtitle = emptyToNull(data.subtitle);
  if (data.imageUrl !== undefined) update.imageUrl = data.imageUrl;
  if (data.linkUrl !== undefined) update.linkUrl = emptyToNull(data.linkUrl);
  if (data.buttonText !== undefined) update.buttonText = emptyToNull(data.buttonText);
  if (data.sortOrder !== undefined) update.sortOrder = data.sortOrder;
  if (data.active !== undefined) update.active = data.active;
  const r = await prisma.banner.updateMany({ where: { id, storeId }, data: update });
  if (r.count !== 1) throw new AppError("NOT_FOUND", "Banner not found", 404);
  const b = await prisma.banner.findFirst({ where: { id, storeId } });
  if (!b) throw new AppError("NOT_FOUND", "Banner not found", 404);
  return toBannerView(b);
}

/** Delete — the banner must belong to storeId (else NOT_FOUND). */
export async function deleteBanner(storeId: string, id: string): Promise<void> {
  const r = await prisma.banner.deleteMany({ where: { id, storeId } });
  if (r.count !== 1) throw new AppError("NOT_FOUND", "Banner not found", 404);
}
