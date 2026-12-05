/**
 * Host → store resolution. PURE and edge-safe: no imports from @shop/db or node-only modules.
 * Exported from "@shop/core/tenant" for src/proxy.ts.
 */

export type HostResolution = { kind: "main" } | { kind: "store"; slug: string } | { kind: "invalid" };

/** Subdomain rule: 3–20 chars, a-z 0-9 and inner hyphens. */
export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$/;

export const RESERVED_SLUGS: readonly string[] = [
  "www", "admin", "api", "app", "main", "mail", "dashboard", "static", "assets", "pay", "staff", "root", "support", "help",
];

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug) && !RESERVED_SLUGS.includes(slug);
}

function splitHost(host: string): { hostname: string; port: string | null } {
  const h = host.trim().toLowerCase();
  if (h.startsWith("[")) {
    // IPv6 literal, e.g. [::1]:3000
    const end = h.indexOf("]");
    const hostname = h.slice(0, end + 1);
    const rest = h.slice(end + 1);
    return { hostname, port: rest.startsWith(":") ? rest.slice(1) : null };
  }
  const idx = h.lastIndexOf(":");
  if (idx === -1) return { hostname: h, port: null };
  return { hostname: h.slice(0, idx), port: h.slice(idx + 1) };
}

function isPrivateIPv4(hostname: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if ([m[1], m[2], m[3], m[4]].some((p) => Number(p) > 255)) return false;
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

function sameHost(a: { hostname: string; port: string | null }, b: { hostname: string; port: string | null }): boolean {
  if (a.hostname !== b.hostname) return false;
  // ROOT_DOMAIN without a port matches any port (e.g. behind a proxy); with a port it must match.
  return b.port === null || a.port === b.port;
}

/**
 * localhost / 127.0.0.1 / private LAN IPs / ROOT_DOMAIN → main
 * <slug>.localhost[:port] or <slug>.<ROOT_DOMAIN> → store
 * anything else → invalid (fail closed)
 */
export function resolveHost(host: string, rootDomain?: string): HostResolution {
  if (!host || host.length > 255) return { kind: "invalid" };
  const rawRoot =
    rootDomain ?? (typeof process !== "undefined" ? process.env.ROOT_DOMAIN : undefined) ?? "fancy-affiliate-canon.ngrok-free.dev";
  // ROOT_DOMAIN is host[:port]; tolerate a pasted URL ("https://x.ngrok-free.dev/") so the public host never fails closed.
  const root = splitHost(rawRoot.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, ""));
  const h = splitHost(host);
  if (h.port !== null && !/^\d{1,5}$/.test(h.port)) return { kind: "invalid" };

  if (h.hostname === "localhost" || h.hostname === "[::1]" || isPrivateIPv4(h.hostname) || sameHost(h, root)) {
    return { kind: "main" };
  }

  const subOf = (parent: string): string | null => {
    if (!h.hostname.endsWith(`.${parent}`)) return null;
    const label = h.hostname.slice(0, -(parent.length + 1));
    return label.includes(".") ? null : label;
  };

  let label = subOf("localhost");
  if (label === null && (root.port === null || h.port === root.port)) label = subOf(root.hostname);
  if (label === null) return { kind: "invalid" };
  if (!isValidSlug(label)) return { kind: "invalid" };
  return { kind: "store", slug: label };
}

/** Only allow safe local paths ("/x/y?z"); everything else becomes the fallback. Prevents open redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || typeof next !== "string" || next.length > 300) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next) || /^\/[a-z]+:/i.test(next)) return fallback;
  return next;
}

// ───────────────────────── Path-based stores (§2, B.5): <main host>/s/<slug>/… ─────────────────────────

/**
 * "/s/demo/game/mlbb" → { slug: "demo", base: "/s/demo", rest: "/game/mlbb" } ("/s/demo" → rest "/").
 * Anything else, or an invalid / reserved slug → null. Used by src/proxy.ts and the browser fetcher.
 */
export function parseStorePath(pathname: string): { slug: string; base: string; rest: string } | null {
  const m = /^\/s\/([^/?#]+)(\/[^?#]*)?$/.exec(pathname);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (!isValidSlug(slug)) return null;
  return { slug, base: `/s/${slug}`, rest: m[2] || "/" };
}

/** Store base ("" or "/s/<slug>") + store-relative path ("/", "/game/x", "/?product=1") → URL path. */
export function withStoreBase(base: string, path: string): string {
  if (!base) return path;
  if (path === "/" || path === "") return base;
  if (path.startsWith("/?") || path.startsWith("/#")) return base + path.slice(1);
  return base + path;
}

/** Browser pathname → store-relative path ("/s/demo/orders" → "/orders"); unchanged when it is not under base. */
export function stripStoreBase(base: string, pathname: string): string {
  if (!base) return pathname;
  if (pathname === base) return "/";
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : pathname;
}

/**
 * Public base URL of a store for links that leave the current page (emails, dashboard, Google SSO return).
 * main → PUBLIC_WEB_URL origin; reseller → origin + "/s/<slug>". Works on any single domain (localhost, LAN IP, ngrok).
 */
export function storeBaseUrl(slug: string, publicWebUrl: string): string {
  const origin = new URL(publicWebUrl).origin;
  return slug === "main" ? origin : `${origin}/s/${slug}`;
}
