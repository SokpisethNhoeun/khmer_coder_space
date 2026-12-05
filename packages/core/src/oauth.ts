import { timingSafeEqual } from "node:crypto";
import { Google, decodeIdToken, generateCodeVerifier, generateState } from "arctic";
import { z } from "zod";
import { prisma } from "@shop/db";
import type { Customer } from "@shop/db";
import { signPayload, verifyPayload } from "./auth";
import { randomToken } from "./crypto";
import { getEnv, isGoogleConfigured } from "./env";
import { AppError } from "./errors";
import { addSeconds, isUniqueViolation, toCustomerDTO } from "./internal";
import { isValidSlug, safeNextPath, storeBaseUrl } from "./tenant";
import type { CustomerDTO } from "./types";

export const OAUTH_COOKIE = "g_oauth";
export const GOOGLE_SIGNUP_COOKIE = "g_signup";

const OAUTH_COOKIE_TTL_SECONDS = 600;
const SSO_TOKEN_TTL_SECONDS = 60;

// ───────────────────────── schemas ─────────────────────────

/** "main" is a reserved-looking but valid store slug (the admin store); everything else must pass isValidSlug. */
const StoreSlug = z
  .string()
  .trim()
  .toLowerCase()
  .refine((s) => s === "main" || isValidSlug(s), "Invalid store");

const StartInput = z.object({
  kind: z.enum(["customer", "reseller"]),
  storeSlug: StoreSlug,
  next: z.string().max(2000).optional().default("/"),
});

const CallbackInput = z.object({
  code: z.string().min(1).max(2048),
  state: z.string().min(1).max(512),
  cookie: z.string().min(1).max(8192),
});

const OAuthCookie = z.object({
  state: z.string().min(1).max(512),
  codeVerifier: z.string().min(1).max(512),
  kind: z.enum(["customer", "reseller"]),
  storeSlug: StoreSlug,
  next: z.string().max(300),
});

const IdTokenClaims = z.object({
  sub: z.string().min(1).max(255),
  email: z.string().trim().toLowerCase().email().max(254),
  email_verified: z.literal(true),
  name: z.string().max(200).optional(),
  picture: z.string().url().max(2000).optional(),
});

type GoogleProfile = { sub: string; email: string; name: string | null; picture: string | null };

const SsoTokenInput = z.object({
  storeId: z.string().min(1).max(64),
  token: z.string().regex(/^[a-f0-9]{32,128}$/),
});

// ───────────────────────── helpers ─────────────────────────

function googleClient(): Google {
  const e = getEnv();
  if (!isGoogleConfigured() || !e.GOOGLE_CLIENT_ID || !e.GOOGLE_CLIENT_SECRET || !e.GOOGLE_REDIRECT_URI) {
    throw new AppError("OAUTH_FAILED", "Google sign-in is not configured", 503);
  }
  return new Google(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET, e.GOOGLE_REDIRECT_URI);
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Main-host absolute URL (the callback always runs on PUBLIC_WEB_URL's host). */
function mainUrl(path: string): string {
  return `${new URL(getEnv().PUBLIC_WEB_URL).origin}${path}`;
}

function customerErrorUrl(slug: string): string {
  return `${storeBaseUrl(slug, getEnv().PUBLIC_WEB_URL)}/login?error=google`;
}

function staffErrorUrl(): string {
  return mainUrl("/staff/login?error=google");
}

function profileFromClaims(claims: unknown): GoogleProfile | null {
  const r = IdTokenClaims.safeParse(claims);
  if (!r.success) return null;
  const name = r.data.name?.trim() || null;
  return { sub: r.data.sub, email: r.data.email, name, picture: r.data.picture ?? null };
}

// ───────────────────────── start ─────────────────────────

/** Google auth URL (openid email profile, PKCE, prompt=select_account) + signed state cookie value (600 s). OAUTH_FAILED if not configured. */
export async function googleStart(input: { kind: "customer" | "reseller"; storeSlug: string; next: string }): Promise<{ url: string; cookie: string }> {
  const parsed = StartInput.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", "Invalid Google sign-in request", 400);
  const { kind, storeSlug } = parsed.data;
  const next = safeNextPath(parsed.data.next);

  const google = googleClient();
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, ["openid", "email", "profile"]);
  url.searchParams.set("prompt", "select_account");

  const cookie = signPayload({ state, codeVerifier, kind, storeSlug, next }, OAUTH_COOKIE_TTL_SECONDS);
  return { url: url.toString(), cookie };
}

// ───────────────────────── callback ─────────────────────────

/** Validate state + code + email_verified; customer → LinkToken + store SSO URL (any email, even the admin's — it is a Customer, never staff);
 *  reseller → staffSession or googleSignup profile; an ADMIN_EMAIL / ADMIN user on kind=reseller is refused (no staff session via Google). */
export async function googleCallback(input: { code: string; state: string; cookie: string }): Promise<{
  redirectTo: string;
  staffSession?: { userId: string; role: "RESELLER"; storeId?: string };
  googleSignup?: { sub: string; email: string; name: string };
}> {
  // Unreadable/expired cookie → we know neither kind nor store: fall back to the main-host staff login error page.
  const cookie = OAuthCookie.safeParse(verifyPayload(typeof input?.cookie === "string" ? input.cookie : null));
  if (!cookie.success) return { redirectTo: staffErrorUrl() };
  const flow = cookie.data;
  const errorUrl = flow.kind === "customer" ? customerErrorUrl(flow.storeSlug) : staffErrorUrl();

  const args = CallbackInput.safeParse(input);
  if (!args.success || !safeEqual(args.data.state, flow.state)) return { redirectTo: errorUrl };

  let profile: GoogleProfile | null;
  try {
    const tokens = await googleClient().validateAuthorizationCode(args.data.code, flow.codeVerifier);
    profile = profileFromClaims(decodeIdToken(tokens.idToken()));
  } catch {
    return { redirectTo: errorUrl };
  }
  if (!profile) return { redirectTo: errorUrl };

  try {
    return flow.kind === "customer"
      ? await customerCallback(flow.storeSlug, flow.next, profile, errorUrl)
      : await resellerCallback(profile, errorUrl);
  } catch {
    return { redirectTo: errorUrl };
  }
}

async function customerCallback(
  slug: string,
  next: string,
  profile: GoogleProfile,
  errorUrl: string,
): Promise<{ redirectTo: string }> {
  const store = await prisma.store.findUnique({ where: { slug }, select: { id: true, status: true } });
  if (!store || store.status !== "ACTIVE") return { redirectTo: errorUrl };

  const customer = await findOrCreateCustomer(store.id, profile);
  if (!customer) return { redirectTo: errorUrl };

  const token = randomToken(32);
  await prisma.linkToken.create({
    data: {
      token,
      purpose: "SSO_LOGIN",
      storeId: store.id,
      customerId: customer.id,
      expiresAt: addSeconds(new Date(), SSO_TOKEN_TTL_SECONDS),
    },
  });

  const base = storeBaseUrl(slug, getEnv().PUBLIC_WEB_URL);
  return {
    redirectTo: `${base}/auth/sso?token=${encodeURIComponent(token)}&next=${encodeURIComponent(safeNextPath(next))}`,
  };
}

/** Find by googleSub, else link by email, else create. Re-reads on unique-violation races. null = cannot link safely. */
async function findOrCreateCustomer(storeId: string, p: GoogleProfile, attempt = 0): Promise<Customer | null> {
  const bySub = await prisma.customer.findUnique({ where: { storeId_googleSub: { storeId, googleSub: p.sub } } });
  if (bySub) return bySub;

  const byEmail = await prisma.customer.findUnique({ where: { storeId_email: { storeId, email: p.email } } });
  if (byEmail) {
    if (byEmail.googleSub && byEmail.googleSub !== p.sub) return null; // linked to another Google account
    try {
      const linked = await prisma.customer.updateMany({
        where: { id: byEmail.id, storeId, googleSub: null },
        data: {
          googleSub: p.sub,
          emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
          ...(byEmail.avatarUrl ? {} : p.picture ? { avatarUrl: p.picture } : {}),
          ...(byEmail.name ? {} : p.name ? { name: p.name } : {}),
        },
      });
      if (linked.count === 1 || attempt > 0) {
        const fresh = await prisma.customer.findUnique({ where: { id: byEmail.id } });
        return fresh && fresh.googleSub === p.sub ? fresh : null;
      }
    } catch (e) {
      if (!isUniqueViolation(e) || attempt > 0) throw e;
    }
    return findOrCreateCustomer(storeId, p, attempt + 1);
  }

  try {
    return await prisma.customer.create({
      data: {
        storeId,
        email: p.email,
        name: p.name ?? p.email.split("@")[0],
        googleSub: p.sub,
        emailVerifiedAt: new Date(),
        avatarUrl: p.picture,
      },
    });
  } catch (e) {
    if (!isUniqueViolation(e) || attempt > 0) throw e;
    return findOrCreateCustomer(storeId, p, attempt + 1);
  }
}

async function resellerCallback(
  p: GoogleProfile,
  errorUrl: string,
): Promise<{
  redirectTo: string;
  staffSession?: { userId: string; role: "RESELLER"; storeId?: string };
  googleSignup?: { sub: string; email: string; name: string };
}> {
  // Google never yields a staff session for the admin.
  if (p.email === getEnv().ADMIN_EMAIL.trim().toLowerCase()) return { redirectTo: errorUrl };

  const select = { id: true, role: true, email: true, googleSub: true, emailVerifiedAt: true, store: { select: { id: true, status: true } } } as const;
  const [bySub, byEmail] = await Promise.all([
    prisma.user.findUnique({ where: { googleSub: p.sub }, select }),
    prisma.user.findUnique({ where: { email: p.email }, select }),
  ]);
  if (bySub?.role === "ADMIN" || byEmail?.role === "ADMIN") return { redirectTo: errorUrl };

  let user = bySub;
  if (!user && byEmail) {
    if (byEmail.googleSub && byEmail.googleSub !== p.sub) return { redirectTo: errorUrl };
    if (!byEmail.googleSub) {
      try {
        const linked = await prisma.user.updateMany({
          where: { id: byEmail.id, role: "RESELLER", googleSub: null },
          data: { googleSub: p.sub, emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date() },
        });
        if (linked.count !== 1) return { redirectTo: errorUrl };
      } catch (e) {
        if (isUniqueViolation(e)) return { redirectTo: errorUrl };
        throw e;
      }
    }
    user = byEmail;
  }

  if (!user) {
    return {
      redirectTo: mainUrl("/reseller/register?google=1"),
      googleSignup: { sub: p.sub, email: p.email, name: p.name ?? p.email.split("@")[0] },
    };
  }
  if (user.role !== "RESELLER") return { redirectTo: errorUrl };

  const store = user.store;
  return {
    redirectTo: mainUrl(store?.status === "PENDING_PAYMENT" ? "/reseller/pending" : "/dashboard"),
    staffSession: { userId: user.id, role: "RESELLER", ...(store ? { storeId: store.id } : {}) },
  };
}

// ───────────────────────── SSO token ─────────────────────────

/** Single-use, 60 s, store-bound (conditional usedAt update). */
export async function consumeSsoToken(storeId: string, token: string): Promise<CustomerDTO> {
  const parsed = SsoTokenInput.safeParse({ storeId, token });
  if (!parsed.success) throw new AppError("UNAUTHORIZED", "Invalid or expired sign-in link", 401);

  const now = new Date();
  const claimed = await prisma.linkToken.updateMany({
    where: { token: parsed.data.token, storeId: parsed.data.storeId, purpose: "SSO_LOGIN", usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (claimed.count !== 1) throw new AppError("UNAUTHORIZED", "Invalid or expired sign-in link", 401);

  const link = await prisma.linkToken.findUnique({ where: { token: parsed.data.token }, select: { customerId: true } });
  if (!link) throw new AppError("UNAUTHORIZED", "Invalid or expired sign-in link", 401);
  const customer = await prisma.customer.findFirst({ where: { id: link.customerId, storeId: parsed.data.storeId } });
  if (!customer) throw new AppError("UNAUTHORIZED", "Invalid or expired sign-in link", 401);
  return toCustomerDTO(customer);
}
