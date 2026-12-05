import { startPasswordReset } from "@shop/core";
import { ForgotPasswordInput } from "@shop/core/client";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

/** POST /api/auth/password/forgot — always { otpId } (decoy when the email is unknown), 10/min/IP. */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`staff-forgot:${clientIp(req)}`, 10, 60_000);
  const { email } = await parseJson(req, ForgotPasswordInput);
  const { otpId } = await startPasswordReset(email, { staff: true });
  return json({ otpId });
});
