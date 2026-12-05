import { getCustomer, type CustomerDTO } from "@shop/core";
import { handle, json } from "@/lib/api";
import { getCustomerSession, requireStore } from "@/lib/session";

/** GET /api/customer/me — the logged-in customer of this store, or null. */
export const GET = handle(async () => {
  const store = await requireStore();
  const s = await getCustomerSession(store);
  const customer: CustomerDTO | null = s ? await getCustomer(store.id, s.customerId) : null;
  return json({ customer });
});
