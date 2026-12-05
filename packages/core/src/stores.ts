import type { ContactInput, StoreOwnerView, StorePublic } from "./types";
/** Store by subdomain slug ("main" = admin store). null if not found. Any status. */
export async function getStoreBySlug(slug: string): Promise<StorePublic | null> { throw new Error("NOT_IMPLEMENTED"); }
/** The main store (slug "main", isMain). NOT_FOUND if the seed has not run. */
export async function getMainStore(): Promise<StorePublic> { throw new Error("NOT_IMPLEMENTED"); }
/** Store by id with owner-facing fields (notifyEachSale, ownerId, createdAt). NOT_FOUND. */
export async function getStoreById(storeId: string): Promise<StoreOwnerView> { throw new Error("NOT_IMPLEMENTED"); }
/** ACTIVE = accepts orders and shows the storefront. (Implemented in the stub: return store.status === "ACTIVE".) */
export function isStoreOpen(store: Pick<StorePublic, "status">): boolean { return store.status === "ACTIVE"; }
/** Footer contact for a store (admin → main store id; reseller → own store id). "" clears a value. */
export async function updateStoreContact(storeId: string, input: ContactInput): Promise<StoreOwnerView> { throw new Error("NOT_IMPLEMENTED"); }

