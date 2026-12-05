import type { NextRequest } from "next/server";
import { AppError, VerifyOtpInput, verifyEmailSignup } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore, setCustomerSession } from "@/lib/session";

/** POST /api/customer/register/verify — checks the code, creates the customer and logs them in. */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-register-verify:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const { otpId, code } = await parseJson(req, VerifyOtpInput);
  const result = await verifyEmailSignup(otpId, code, { purpose: "CUSTOMER_SIGNUP", storeId: store.id });
  if (result.kind !== "customer") throw new AppError("OTP_INVALID", "Invalid or expired code", 400);
  await setCustomerSession({ customerId: result.customer.id, storeId: store.id });
  return json({ customer: result.customer });
});
