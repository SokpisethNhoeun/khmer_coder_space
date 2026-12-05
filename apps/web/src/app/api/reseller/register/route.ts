import { AppError, ResellerSignupInput, checkSlug, startEmailSignup } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

/** POST /api/reseller/register — email path: validate, then send the OTP (no account yet, §4.4). */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`reseller-register:${clientIp(req)}`, 5, 60_000);
  const { name, email, password, phone, storeName, slug } = await parseJson(req, ResellerSignupInput);
  const c = await checkSlug(slug);
  if (!c.available) throw new AppError("SLUG_TAKEN", c.reason ?? "This subdomain is not available", 409);
  const { otpId, resendAfter } = await startEmailSignup({
    purpose: "RESELLER_SIGNUP",
    name,
    email,
    password,
    extra: { phone, storeName, slug },
  });
  return json({ otpId, resendAfter });
});
