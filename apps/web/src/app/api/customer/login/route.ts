import type { NextRequest } from "next/server";
import { LoginInput, loginCustomer } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore, setCustomerSession } from "@/lib/session";

/** POST /api/customer/login — email + password login for the current store. */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-login:${clientIp(req)}`, 5, 60_000);
  const store = await requireStore();
  const { email, password } = await parseJson(req, LoginInput);
  const customer = await loginCustomer(store.id, email, password);
  await setCustomerSession({ customerId: customer.id, storeId: store.id });
  return json({ customer });
});
