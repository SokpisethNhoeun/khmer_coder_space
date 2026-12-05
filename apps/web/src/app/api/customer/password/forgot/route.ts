import type { NextRequest } from "next/server";
import { ForgotPasswordInput, startPasswordReset } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireStore } from "@/lib/session";

/** POST /api/customer/password/forgot — always returns an otpId (never reveals whether the email exists). */
export const POST = handle(async (req: NextRequest) => {
  rateLimit(`cust-forgot:${clientIp(req)}`, 10, 60_000);
  const store = await requireStore();
  const { email } = await parseJson(req, ForgotPasswordInput);
  const { otpId } = await startPasswordReset(email, { storeId: store.id });
  return json({ otpId });
});
