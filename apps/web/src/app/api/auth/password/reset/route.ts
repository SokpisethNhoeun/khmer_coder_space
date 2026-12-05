import { completePasswordReset } from "@shop/core";
import { ResetPasswordInput } from "@shop/core/client";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

/** POST /api/auth/password/reset — staff-scoped OTP + new password, 10/min/IP. */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`staff-reset:${clientIp(req)}`, 10, 60_000);
  const { otpId, code, newPassword } = await parseJson(req, ResetPasswordInput);
  await completePasswordReset(otpId, code, newPassword, { staff: true });
  return json({ ok: true });
});
