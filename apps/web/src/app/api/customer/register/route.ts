import type { NextRequest } from "next/server";
import { CustomerSignupInput, startEmailSignup } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore } from "@/lib/session";

/** POST /api/customer/register — starts the email signup OTP for the current store. */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-register:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const body = await parseJson(req, CustomerSignupInput);
  const { otpId, resendAfter } = await startEmailSignup({
    purpose: "CUSTOMER_SIGNUP",
    storeId: store.id,
    name: body.name,
    email: body.email,
    password: body.password,
  });
  return json({ otpId, resendAfter });
});
