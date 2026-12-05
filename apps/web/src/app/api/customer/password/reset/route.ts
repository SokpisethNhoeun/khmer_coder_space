import type { NextRequest } from "next/server";
import { ResetPasswordInput, completePasswordReset } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore } from "@/lib/session";

/** POST /api/customer/password/reset — verifies the reset code and sets the new password. */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-reset:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const { otpId, code, newPassword } = await parseJson(req, ResetPasswordInput);
  await completePasswordReset(otpId, code, newPassword, { storeId: store.id });
  return json({ ok: true });
});
