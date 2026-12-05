import { prisma } from "@shop/db";
import { AppError } from "./errors";
import { toStoreOwnerView, toStorePublic } from "./internal";
import { ContactInput } from "./types";
import type { StoreOwnerView, StorePublic } from "./types";

const MAIN_SLUG = "main";

/** Store by subdomain slug ("main" = admin store). null if not found. Any status. */
export async function getStoreBySlug(slug: string): Promise<StorePublic | null> {
  if (typeof slug !== "string" || slug.length === 0 || slug.length > 40) return null;
  const store = await prisma.store.findUnique({ where: { slug: slug.toLowerCase() } });
  return store ? toStorePublic(store) : null;
}

/** The main store (slug "main", isMain). NOT_FOUND if the seed has not run. */
export async function getMainStore(): Promise<StorePublic> {
  const store = await prisma.store.findFirst({ where: { slug: MAIN_SLUG, isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Main store not found", 404);
  return toStorePublic(store);
}

/** Store by id with owner-facing fields (notifyEachSale, ownerId, createdAt). NOT_FOUND. */
export async function getStoreById(storeId: string): Promise<StoreOwnerView> {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  return toStoreOwnerView(store);
}

/** ACTIVE = accepts orders and shows the storefront. (Implemented in the stub: return store.status === "ACTIVE".) */
export function isStoreOpen(store: Pick<StorePublic, "status">): boolean { return store.status === "ACTIVE"; }

/** undefined → leave unchanged; "" → clear (null); otherwise the trimmed value. */
function contactValue(v: string | undefined): string | null | undefined {
  if (v === undefined) return undefined;
  return v === "" ? null : v;
}

/** Footer contact for a store (admin → main store id; reseller → own store id). "" clears a value. */
export async function updateStoreContact(storeId: string, input: ContactInput): Promise<StoreOwnerView> {
  const parsed = ContactInput.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid contact details");

  const exists = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true } });
  if (!exists) throw new AppError("NOT_FOUND", "Store not found", 404);

  const updated = await prisma.store.update({
    where: { id: storeId },
    data: {
      contactTelegram: contactValue(parsed.data.contactTelegram),
      contactPhone: contactValue(parsed.data.contactPhone),
    },
  });
  return toStoreOwnerView(updated);
}
