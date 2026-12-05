/**
 * Server-only helpers for the reseller pages + API routes.
 * The Google callback stores the verified profile in the signed GOOGLE_SIGNUP_COOKIE (30 min).
 */
import { z } from "zod";
import { GOOGLE_SIGNUP_COOKIE, getEnv, getStaffUser, verifyPayload } from "@shop/core";
import { getStaffSession, readCookie } from "@/lib/session";

export type GoogleSignupProfile = { sub: string; email: string; name: string };

const Profile = z.object({
  sub: z.string().trim().min(1).max(255),
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().max(80),
});

/** Verified Google profile from the signed g_signup cookie, or null when missing/expired/tampered. */
export async function readGoogleSignupProfile(): Promise<GoogleSignupProfile | null> {
  const raw = verifyPayload<{ sub: string; email: string; name: string }>(await readCookie(GOOGLE_SIGNUP_COOKIE));
  const parsed = Profile.safeParse(raw);
  if (!parsed.success) return null;
  const { sub, email } = parsed.data;
  const name = parsed.data.name || email.split("@")[0] || "Reseller";
  return { sub, email, name };
}

/** True when the request already carries a valid RESELLER staff session (role re-checked in the DB). */
export async function hasResellerSession(): Promise<boolean> {
  const s = await getStaffSession();
  if (!s || s.role !== "RESELLER") return false;
  try {
    const user = await getStaffUser(s.userId);
    return !!user && user.role === "RESELLER" && !!user.storeId;
  } catch {
    return false;
  }
}

/** PUBLIC_WEB_URL origin (used for the store URL preview "<origin>/s/<slug>"). */
export function publicOrigin(): string {
  return new URL(getEnv().PUBLIC_WEB_URL).origin;
}
