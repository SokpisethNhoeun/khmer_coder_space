import type { NextRequest } from "next/server";
import { z } from "zod";
import { ResendOtpInput, resendOtp } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore } from "@/lib/session";

const CustomerResendInput = ResendOtpInput.extend({
  purpose: z.enum(["CUSTOMER_SIGNUP", "PASSWORD_RESET"]).default("CUSTOMER_SIGNUP"),
});

/** POST /api/otp/resend — new code for a customer OTP of this store (60 s cooldown enforced in core). */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`otp-resend:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const { otpId, purpose } = await parseJson(req, CustomerResendInput);
  const { resendAfter } = await resendOtp(otpId, { purpose, storeId: store.id });
  return json({ resendAfter });
});
