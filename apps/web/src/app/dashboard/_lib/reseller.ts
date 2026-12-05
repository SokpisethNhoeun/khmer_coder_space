import { cache } from "react";
import { redirect } from "next/navigation";
import {
  getEnv,
  getStaffUser,
  getStoreById,
  storeBaseUrl,
  type StaffUserDTO,
  type StoreOwnerView,
} from "@shop/core";
import { requireResellerPage } from "@/lib/session";

export type ResellerContext = {
  userId: string;
  storeId: string;
  user: StaffUserDTO;
  store: StoreOwnerView;
  /** CLOSING / CLOSED / SUSPENDED: dashboard is read-only (withdrawals still allowed). */
  readOnly: boolean;
  /** Public store URL: storeBaseUrl(slug, PUBLIC_WEB_URL). */
  storeUrl: string;
};

/** Server pages/layout of /dashboard: reseller guard + own user and store. Cached per request. */
export const getResellerContext = cache(async (): Promise<ResellerContext> => {
  const { userId, storeId } = await requireResellerPage();
  const user = await getStaffUser(userId);
  if (!user) redirect("/staff/login?next=/dashboard");
  const store = await getStoreById(storeId);
  return {
    userId,
    storeId,
    user,
    store,
    readOnly: store.status !== "ACTIVE",
    storeUrl: storeBaseUrl(store.slug, getEnv().PUBLIC_WEB_URL),
  };
});
