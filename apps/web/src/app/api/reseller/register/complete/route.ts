import { AppError, GOOGLE_SIGNUP_COOKIE, ResellerGoogleCompleteInput, getEnv, registerReseller } from "@shop/core";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { deleteCookie, requireMainHost, setStaffSession } from "@/lib/session";
import { readGoogleSignupProfile } from "@/app/reseller/_lib/google-signup";

/** POST /api/reseller/register/complete — Google path. Name/email come ONLY from the signed g_signup cookie. */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`reseller-register:${clientIp(req)}`, 5, 60_000);
  const profile = await readGoogleSignupProfile();
  if (!profile) {
    throw new AppError("UNAUTHORIZED", "Google sign-up expired. Please continue with Google again.", 401);
  }
  const body = await parseJson(req, ResellerGoogleCompleteInput);
  // Google never creates a staff account for the admin address (§4.11 step 5).
  if (profile.email.toLowerCase() === getEnv().ADMIN_EMAIL.trim().toLowerCase()) {
    throw new AppError("FORBIDDEN", "This Google account cannot be used for a reseller account.", 403);
  }
  const { userId, storeId } = await registerReseller({
    name: profile.name,
    email: profile.email,
    phone: body.phone,
    storeName: body.storeName,
    slug: body.slug,
    googleSub: profile.sub,
  });
  await setStaffSession({ userId, role: "RESELLER", storeId });
  await deleteCookie(GOOGLE_SIGNUP_COOKIE);
  return json({ redirectTo: "/reseller/pending" });
});
