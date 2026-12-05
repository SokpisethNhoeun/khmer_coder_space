import { AppError, VerifyOtpInput, verifyEmailSignup } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost, setStaffSession } from "@/lib/session";

/** POST /api/reseller/register/verify — check code → registerReseller → mark code used (core), then set the staff session. */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`reseller-verify:${clientIp(req)}`, 10, 60_000);
  const { otpId, code } = await parseJson(req, VerifyOtpInput);
  const r = await verifyEmailSignup(otpId, code, { purpose: "RESELLER_SIGNUP" });
  if (r.kind !== "reseller") throw new AppError("OTP_INVALID", "Invalid or expired code", 400);
  await setStaffSession({ userId: r.userId, role: "RESELLER", storeId: r.storeId });
  return json({ redirectTo: "/reseller/pending" });
});
