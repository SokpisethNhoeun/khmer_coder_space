import { NextResponse } from "next/server";
import { z } from "zod";
import { OAUTH_COOKIE, getEnv, googleStart } from "@shop/core";
import { isValidSlug, safeNextPath, storeBaseUrl } from "@shop/core/client";
import { handle, parseQuery } from "@/lib/api";
import { requireMainHost, setShortCookie } from "@/lib/session";

const STATE_COOKIE_TTL = 600;

const Query = z.object({
  kind: z.enum(["customer", "reseller"]),
  store: z
    .string()
    .trim()
    .toLowerCase()
    .max(20)
    .default("main")
    .refine((s) => s === "main" || isValidSlug(s), "Invalid store"),
  next: z.string().max(300).optional(),
});

function redirectTo(target: string): NextResponse {
  return NextResponse.redirect(new URL(target, getEnv().PUBLIC_WEB_URL), 302);
}

/** Best-effort failure page from the raw query: customer → that store's /login?error=google, else staff login. */
function failureTarget(searchParams: URLSearchParams): string {
  if (searchParams.get("kind") === "customer") {
    const raw = (searchParams.get("store") ?? "main").trim().toLowerCase();
    const slug = raw === "main" || isValidSlug(raw) ? raw : "main";
    return `${storeBaseUrl(slug, getEnv().PUBLIC_WEB_URL)}/login?error=google`;
  }
  return "/staff/login?error=google";
}

/** GET /api/oauth/google/start?kind=customer|reseller&store=<slug>&next=<path> → Google (state + PKCE in a 10-min signed cookie). */
export const GET = handle(async (req) => {
  await requireMainHost();
  try {
    const q = parseQuery(req, Query);
    const next = safeNextPath(q.next, q.kind === "reseller" ? "/dashboard" : "/");
    const { url, cookie } = await googleStart({ kind: q.kind, storeSlug: q.store, next });
    await setShortCookie(OAUTH_COOKIE, cookie, STATE_COOKIE_TTL);
    return NextResponse.redirect(url, 302);
  } catch (e) {
    const reason = e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : "error";
    console.error(`[oauth] google start failed: ${reason}`);
    return redirectTo(failureTarget(req.nextUrl.searchParams));
  }
});
