import type { CustomerDTO } from "./types";
export const OAUTH_COOKIE = "g_oauth";
export const GOOGLE_SIGNUP_COOKIE = "g_signup";
/** Google auth URL (openid email profile, PKCE, prompt=select_account) + signed state cookie value (600 s). OAUTH_FAILED if not configured. */
export async function googleStart(input: { kind: "customer" | "reseller"; storeSlug: string; next: string }): Promise<{ url: string; cookie: string }> { throw new Error("NOT_IMPLEMENTED"); }
/** Validate state + code + email_verified; customer → LinkToken + store SSO URL (any email, even the admin's — it is a Customer, never staff);
 *  reseller → staffSession or googleSignup profile; an ADMIN_EMAIL / ADMIN user on kind=reseller is refused (no staff session via Google). */
export async function googleCallback(input: { code: string; state: string; cookie: string }): Promise<{
  redirectTo: string;
  staffSession?: { userId: string; role: "RESELLER"; storeId?: string };
  googleSignup?: { sub: string; email: string; name: string };
}> { throw new Error("NOT_IMPLEMENTED"); }
/** Single-use, 60 s, store-bound (conditional usedAt update). */
export async function consumeSsoToken(storeId: string, token: string): Promise<CustomerDTO> { throw new Error("NOT_IMPLEMENTED"); }
