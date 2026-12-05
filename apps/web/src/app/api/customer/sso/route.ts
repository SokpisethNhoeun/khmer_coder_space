import type { NextRequest } from "next/server";
import { z } from "zod";
import { consumeSsoToken } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore, setCustomerSession } from "@/lib/session";

const SsoInput = z.object({ token: z.string().min(10).max(200) });

/** POST /api/customer/sso — exchanges a single-use Google SSO token for this store's customer cookie. */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-sso:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const { token } = await parseJson(req, SsoInput);
  const customer = await consumeSsoToken(store.id, token);
  await setCustomerSession({ customerId: customer.id, storeId: store.id });
  return json({ ok: true });
});
