/**
 * Route-handler helpers (§6 API rules, §9):
 * - errors → { error: { code, message } } with the right status
 * - state-changing requests must be JSON and same-origin (CSRF guard, A.4.1 #7)
 * - zod parsing for bodies and query strings
 * - in-memory rate limiting
 */
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type z } from "zod";
import { AppError, isAppError } from "@shop/core/client";

type RouteCtx<P> = { params: Promise<P> };

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function errorResponse(code: string, message: string, status: number): NextResponse {
  return json({ error: { code, message } }, status);
}

/** Origin (or Referer) host must equal the request host. Missing both → rejected. */
function assertSameOrigin(req: NextRequest): void {
  const host = req.headers.get("host");
  const source = req.headers.get("origin") ?? req.headers.get("referer");
  if (!host || !source) throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  let sourceHost: string;
  try {
    sourceHost = new URL(source).host;
  } catch {
    throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  }
  if (sourceHost.toLowerCase() !== host.toLowerCase()) {
    throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  }
}

function assertJson(req: NextRequest): void {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("application/json")) {
    throw new AppError("VALIDATION", "Content-Type must be application/json", 415);
  }
}

/** Wrap a route handler: CSRF + JSON checks for unsafe methods, uniform error mapping. */
export function handle<P = Record<string, string>>(
  fn: (req: NextRequest, ctx: RouteCtx<P>) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: RouteCtx<P>): Promise<Response> => {
    try {
      if (UNSAFE_METHODS.has(req.method)) {
        assertSameOrigin(req);
        assertJson(req);
      }
      return await fn(req, ctx);
    } catch (e) {
      if (isAppError(e)) return errorResponse(e.code, e.message, e.status);
      if (e instanceof ZodError) {
        const first = e.issues[0];
        const where = first?.path?.length ? `${first.path.join(".")}: ` : "";
        return errorResponse("VALIDATION", `${where}${first?.message ?? "Invalid input"}`, 400);
      }
      // Next.js control-flow errors (redirect/notFound) must propagate.
      if (e && typeof e === "object" && "digest" in e && typeof (e as { digest: unknown }).digest === "string") {
        const digest = (e as { digest: string }).digest;
        if (digest.startsWith("NEXT_")) throw e;
      }
      console.error(`[api] ${req.method} ${req.nextUrl.pathname} failed:`, e instanceof Error ? e.message : "unknown error");
      return errorResponse("INTERNAL", "Something went wrong. Please try again.", 500);
    }
  };
}

/** Parse + validate a JSON body. Empty body is treated as {}. */
export async function parseJson<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  assertJson(req);
  let raw: unknown = {};
  const text = await req.text();
  if (text.trim()) {
    if (text.length > 100_000) throw new AppError("VALIDATION", "Request body too large", 413);
    try {
      raw = JSON.parse(text);
    } catch {
      throw new AppError("VALIDATION", "Invalid JSON body", 400);
    }
  }
  return schema.parse(raw);
}

/** Parse + validate the query string (single values only). */
export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.infer<S> {
  const obj: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    if (!(k in obj)) obj[k] = v;
  });
  return schema.parse(obj);
}

// ───────────────────────── rate limiting (in-memory, per process) ─────────────────────────
const buckets = new Map<string, number[]>();

/** Sliding-window limiter. Throws RATE_LIMITED (429) when `limit` hits occur within `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a minute and try again.", 429);
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "local";
}
