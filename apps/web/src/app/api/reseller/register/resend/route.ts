import { ResendOtpInput, resendOtp } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

/** POST /api/reseller/register/resend — new code for a reseller signup OTP (60 s cooldown enforced in core). */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`reseller-resend:${clientIp(req)}`, 10, 60_000);
  const { otpId } = await parseJson(req, ResendOtpInput);
  return json(await resendOtp(otpId, { purpose: "RESELLER_SIGNUP" }));
});
