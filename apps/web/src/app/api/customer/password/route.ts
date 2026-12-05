import { SetPasswordInput, setCustomerPassword } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

/** POST /api/customer/password — a Google-only customer adds a password. */
export const POST = handle(async (req) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  rateLimit(`cust-pw:${clientIp(req)}`, 10, 60_000);
  const body = await parseJson(req, SetPasswordInput);
  const customer = await setCustomerPassword(s.customerId, body);
  return json({ customer });
});
