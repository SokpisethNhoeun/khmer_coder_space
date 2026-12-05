import { AppError, getStaffUser } from "@shop/core";
import { requireReseller } from "@/lib/session";

/**
 * Reseller write guard (§6): requireReseller() + the own store must be ACTIVE.
 * Use for every reseller write EXCEPT withdrawals (allowed while CLOSING/CLOSED/SUSPENDED → requireReseller()).
 * storeId always comes from the DB (session user's own store), never from the request.
 */
export async function requireWritableReseller(): Promise<{ userId: string; storeId: string }> {
  const r = await requireReseller();
  const user = await getStaffUser(r.userId);
  if (!user || user.storeId !== r.storeId) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (user.storeStatus !== "ACTIVE") {
    throw new AppError("STORE_UNAVAILABLE", "Your store is not active, so the dashboard is read-only.", 403);
  }
  return r;
}
