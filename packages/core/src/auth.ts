import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "./env";

/** Upper bound for a signed token we are willing to parse (cookies are ~4 KB max). */
const MAX_TOKEN_LENGTH = 8192;

type Envelope = { d: Record<string, unknown>; exp: number };

function hmac(body: string): string {
  return createHmac("sha256", getEnv().JWT_SECRET).update(body).digest("base64url");
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** HMAC-SHA256(JWT_SECRET) signed payload with expiry: "base64url(payload).base64url(sig)". */
export function signPayload(data: Record<string, unknown>, ttlSeconds: number): string {
  const ttl = Number.isFinite(ttlSeconds) && ttlSeconds > 0 ? Math.floor(ttlSeconds) : 0;
  // exp is in seconds since the epoch; data is nested so its own keys can never collide with exp.
  const envelope: Envelope = { d: data, exp: Math.floor(Date.now() / 1000) + ttl };
  const body = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
  return `${body}.${hmac(body)}`;
}

/** Timing-safe verify + expiry; data or null. */
export function verifyPayload<T extends Record<string, unknown>>(token: string | null | undefined): T | null {
  try {
    if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    if (!body || !sig || !/^[A-Za-z0-9_-]+$/.test(body) || !/^[A-Za-z0-9_-]+$/.test(sig)) return null;

    const expected = Buffer.from(hmac(body), "utf8");
    const given = Buffer.from(sig, "utf8");
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

    const parsed: unknown = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!isPlainObject(parsed)) return null;
    const { d, exp } = parsed;
    if (typeof exp !== "number" || !Number.isFinite(exp)) return null;
    if (Math.floor(Date.now() / 1000) >= exp) return null;
    if (!isPlainObject(d)) return null;
    return d as T;
  } catch {
    return null;
  }
}
