/**
 * Sessions (§2): jose JWT in httpOnly cookies, SameSite=Lax, 7 days, signed with JWT_SECRET.
 * - Staff cookie "sid" (main host): { sub: userId, role, storeId? }
 * - Customer cookie "cid_<slug>" (one per store — /s/<slug> stores share one host; host-only): { sub: customerId, storeId }
 * IDs NEVER come from request bodies — only from these cookies + the host.
 * Server-only module.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import {
  AppError,
  getCustomer,
  getEnv,
  getStaffUser,
  type StaffSession,
  type StorePublic,
} from "@shop/core";
import { getCurrentStore, getStoreSlug, isMainHost } from "./store";

const STAFF_COOKIE = "sid";
/** One customer cookie per store, so path-based stores on the same host never overwrite each other's login. */
const customerCookie = (slug: string): string => `cid_${slug}`;
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getEnv().JWT_SECRET);
}

function secureCookies(): boolean {
  return getEnv().PUBLIC_WEB_URL.startsWith("https://");
}

async function sign(payload: Record<string, unknown>, subject: string, ttl: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(secretKey());
}

async function verify(token: string | undefined): Promise<Record<string, unknown> | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function setCookie(name: string, value: string, maxAge: number): Promise<void> {
  const jar = await cookies();
  jar.set(name, value, { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge });
}

// ───────────────────────── generic short-lived cookies (OAuth state, Google signup) ─────────────────────────

/** httpOnly, SameSite=Lax cookie for short-lived server data (value should already be signed). */
export async function setShortCookie(name: string, value: string, maxAgeSeconds: number): Promise<void> {
  await setCookie(name, value, maxAgeSeconds);
}

export async function readCookie(name: string): Promise<string | null> {
  const jar = await cookies();
  return jar.get(name)?.value ?? null;
}

export async function deleteCookie(name: string): Promise<void> {
  const jar = await cookies();
  jar.set(name, "", { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge: 0 });
}

// ───────────────────────── staff ─────────────────────────

export async function getStaffSession(): Promise<StaffSession | null> {
  const p = await verify((await cookies()).get(STAFF_COOKIE)?.value);
  if (!p || typeof p.sub !== "string") return null;
  if (p.role !== "ADMIN" && p.role !== "RESELLER") return null;
  return { userId: p.sub, role: p.role, storeId: typeof p.storeId === "string" ? p.storeId : undefined };
}

export async function setStaffSession(s: StaffSession): Promise<void> {
  const token = await sign({ role: s.role, ...(s.storeId ? { storeId: s.storeId } : {}) }, s.userId, SESSION_TTL);
  await setCookie(STAFF_COOKIE, token, SESSION_TTL);
}

export async function clearStaffSession(): Promise<void> {
  await deleteCookie(STAFF_COOKIE);
}

/** Throws NOT_FOUND (404) on reseller hosts. */
export async function requireMainHost(): Promise<void> {
  if (!(await isMainHost())) throw new AppError("NOT_FOUND", "Not found", 404);
}

/** Admin API guard. Re-checks the role in the DB (a demoted/deleted user loses access immediately). */
export async function requireAdmin(): Promise<{ userId: string }> {
  await requireMainHost();
  const s = await getStaffSession();
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const user = await getStaffUser(s.userId);
  if (!user) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (user.role !== "ADMIN") throw new AppError("FORBIDDEN", "Admins only", 403);
  return { userId: user.id };
}

/** Reseller API guard. storeId comes from the DB (the user's own store), never from the request. */
export async function requireReseller(): Promise<{ userId: string; storeId: string }> {
  await requireMainHost();
  const s = await getStaffSession();
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const user = await getStaffUser(s.userId);
  if (!user) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (user.role !== "RESELLER" || !user.storeId) throw new AppError("FORBIDDEN", "Resellers only", 403);
  return { userId: user.id, storeId: user.storeId };
}

/** For admin server pages/layouts: redirects to /staff/login when not allowed. */
export async function requireAdminPage(): Promise<{ userId: string }> {
  let result: { userId: string } | null = null;
  try {
    result = await requireAdmin();
  } catch {
    result = null;
  }
  if (result) return result;
  // A logged-in reseller goes to their own area instead of looping through the login page.
  const s = await getStaffSession();
  redirect(s?.role === "RESELLER" ? "/dashboard" : "/staff/login?next=/admin");
}

/** For reseller server pages/layouts: redirects to /staff/login when not allowed (admins go to /admin). */
export async function requireResellerPage(): Promise<{ userId: string; storeId: string }> {
  let result: { userId: string; storeId: string } | null = null;
  try {
    result = await requireReseller();
  } catch {
    result = null;
  }
  if (result) return result;
  const s = await getStaffSession();
  redirect(s?.role === "ADMIN" ? "/admin" : "/staff/login?next=/dashboard");
}

// ───────────────────────── customers ─────────────────────────

/** Customer session for THIS store only (cookie storeId must equal store.id). */
export async function getCustomerSession(store: StorePublic): Promise<{ customerId: string; storeId: string } | null> {
  const p = await verify((await cookies()).get(customerCookie(store.slug))?.value);
  if (!p || typeof p.sub !== "string" || typeof p.storeId !== "string") return null;
  if (p.storeId !== store.id) return null;
  return { customerId: p.sub, storeId: p.storeId };
}

/** Sets the cookie of the CURRENT request's store (x-store-slug from the proxy). */
export async function setCustomerSession(c: { customerId: string; storeId: string }): Promise<void> {
  const token = await sign({ storeId: c.storeId }, c.customerId, SESSION_TTL);
  await setCookie(customerCookie(await getStoreSlug()), token, SESSION_TTL);
}

export async function clearCustomerSession(): Promise<void> {
  await deleteCookie(customerCookie(await getStoreSlug()));
}

/** Store of the current host. STORE_UNAVAILABLE (403) when missing or not ACTIVE. */
export async function requireStore(): Promise<StorePublic> {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") {
    throw new AppError("STORE_UNAVAILABLE", "This store is unavailable", 403);
  }
  return store;
}

/** Logged-in customer of this store (verified against the DB). UNAUTHORIZED (401) otherwise. */
export async function requireCustomer(store: StorePublic): Promise<{ customerId: string; storeId: string }> {
  const s = await getCustomerSession(store);
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const customer = await getCustomer(store.id, s.customerId);
  if (!customer) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  return s;
}
