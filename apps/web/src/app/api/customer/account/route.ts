import { getAccount } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

/** GET /api/customer/account → AccountView of the logged-in customer of this store. */
export const GET = handle(async () => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  return json(await getAccount(s.customerId));
});
