import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AppError,
  GOOGLE_SIGNUP_COOKIE,
  OAUTH_COOKIE,
  getEnv,
  getStaffUser,
  googleCallback,
  signPayload,
  verifyPayload,
} from "@shop/core";
import { isValidSlug, safeNextPath, storeBaseUrl } from "@shop/core/client";
import { handle } from "@/lib/api";
import { deleteCookie, readCookie, requireMainHost, setShortCookie, setStaffSession } from "@/lib/session";

const GOOGLE_SIGNUP_TTL = 1800;

const CallbackQuery = z.object({
  code: z.string().min(1).max(2048),
  state: z.string().min(1).max(512),
});

function redirectTo(target: string): NextResponse {
  return NextResponse.redirect(new URL(target, getEnv().PUBLIC_WEB_URL), 302);
}

/** Only safe local paths or URLs on our own public origin (store SSO URLs). null otherwise. */
function safeTarget(target: string): string | null {
  if (safeNextPath(target, "") !== "") return target;
  const origin = new URL(getEnv().PUBLIC_WEB_URL).origin;
  return target.startsWith(`${origin}/`) ? target : null;
}

/** Failure page from the (signed) state cookie: customer → that store's /login?error=google, else staff login. */
function failureTarget(cookie: string | null): string {
  const data = verifyPayload<{ kind?: string; storeSlug?: string; store?: string }>(cookie);
  if (data?.kind === "customer") {
    const raw = String(data.storeSlug ?? data.store ?? "main").trim().toLowerCase();
    const slug = raw === "main" || isValidSlug(raw) ? raw : "main";
    return `${storeBaseUrl(slug, getEnv().PUBLIC_WEB_URL)}/login?error=google`;
  }
  return "/staff/login?error=google";
}

/** GET /api/oauth/google/callback — the single Google callback (main host). Never gives an admin a session. */
export const GET = handle(async (req) => {
  await requireMainHost();
  const cookie = await readCookie(OAUTH_COOKIE);
  await deleteCookie(OAUTH_COOKIE);

  try {
    const parsed = CallbackQuery.safeParse({
      code: req.nextUrl.searchParams.get("code") ?? "",
      state: req.nextUrl.searchParams.get("state") ?? "",
    });
    if (!parsed.success || !cookie) throw new AppError("OAUTH_FAILED", "Google sign-in failed", 400);

    const result = await googleCallback({ code: parsed.data.code, state: parsed.data.state, cookie });
    const target = safeTarget(result.redirectTo);
    if (!target) throw new AppError("OAUTH_FAILED", "Unsafe redirect", 400);

    if (result.staffSession) {
      // Admin never via Google: re-check the role in the DB before issuing a staff session.
      const user = await getStaffUser(result.staffSession.userId);
      if (!user || user.role !== "RESELLER") throw new AppError("FORBIDDEN", "Google sign-in is for resellers only", 403);
      await setStaffSession({ userId: user.id, role: "RESELLER", storeId: user.storeId ?? undefined });
    } else if (result.googleSignup) {
      const { sub, email, name } = result.googleSignup;
      await setShortCookie(GOOGLE_SIGNUP_COOKIE, signPayload({ sub, email, name }, GOOGLE_SIGNUP_TTL), GOOGLE_SIGNUP_TTL);
    }

    return redirectTo(target);
  } catch (e) {
    const reason = e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : "error";
    console.error(`[oauth] google callback failed: ${reason}`);
    return redirectTo(failureTarget(cookie));
  }
});
