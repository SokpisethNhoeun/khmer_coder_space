import { NextResponse, type NextRequest } from "next/server";
import { parseStorePath, resolveHost } from "@shop/core/tenant";

/**
 * Next 16 request proxy — host parsing only, no DB (§2, §13).
 * - Invalid hosts fail closed (404), never mapped to the main store.
 * - `x-store-slug` / `x-store-base` are ALWAYS overwritten here; any client-supplied value is discarded.
 * - Path-based stores (public single domain, B.5): main host + /s/<slug>/<rest> → rewrite to /<rest> as store <slug>.
 * - Staff / payment routes exist only on the main store (never on a subdomain store or under /s/<slug>).
 */
const MAIN_ONLY_PREFIXES = [
  "/admin", "/dashboard", "/staff", "/reseller", "/pay",
  "/api/admin", "/api/reseller", "/api/auth", "/api/oauth", "/api/pay",
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function proxy(req: NextRequest) {
  const r = resolveHost(req.headers.get("host") ?? "");
  if (r.kind === "invalid") {
    return new NextResponse("Unknown host", { status: 404 });
  }

  const { pathname } = req.nextUrl;
  const headers = new Headers(req.headers);
  headers.delete("x-store-base");

  // Path-based store on the main host: /s/<slug>/<rest> renders /<rest> for store <slug>.
  if (r.kind === "main" && matchesPrefix(pathname, "/s")) {
    const p = parseStorePath(pathname);
    if (!p || MAIN_ONLY_PREFIXES.some((x) => matchesPrefix(p.rest, x)) || matchesPrefix(p.rest, "/s")) {
      return new NextResponse("Not found", { status: 404 });
    }
    headers.set("x-store-slug", p.slug);
    headers.set("x-store-base", p.base);
    const url = req.nextUrl.clone();
    url.pathname = p.rest;
    return NextResponse.rewrite(url, { request: { headers } });
  }

  if (r.kind === "store" && MAIN_ONLY_PREFIXES.some((p) => matchesPrefix(pathname, p))) {
    return new NextResponse("Not found", { status: 404 });
  }

  headers.set("x-store-slug", r.kind === "store" ? r.slug : "main");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
