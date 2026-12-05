import { AppError, ResellerUpgradeInput, getCustomer, upgradeCustomerToReseller } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireCustomer, requireMainHost, setStaffSession } from "@/lib/session";
import { getCurrentStore } from "@/lib/store";

/** POST /api/reseller/upgrade (§4.13) — main-store customer (cid_main) → reseller. Name/email from the customer row. */
export const POST = handle(async (req) => {
  rateLimit(`reseller-upgrade:${clientIp(req)}`, 5, 60_000);
  await requireMainHost();
  const store = await getCurrentStore();
  if (!store || !store.isMain) throw new AppError("NOT_FOUND", "Not found", 404);
  const { customerId } = await requireCustomer(store);
  const body = await parseJson(req, ResellerUpgradeInput);
  const customer = await getCustomer(store.id, customerId);
  if (!customer) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (!customer.hasGoogle && !body.password) {
    throw new AppError("VALIDATION", "password: Password is required", 400);
  }
  const { userId, storeId } = await upgradeCustomerToReseller(customerId, body);
  await setStaffSession({ userId, role: "RESELLER", storeId });
  return json({ redirectTo: "/reseller/pending" });
});
