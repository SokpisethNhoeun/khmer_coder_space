/** Server-only helpers for the storefront auth pages (imports @shop/core — never import from "use client" files). */
import { getEnv, isGoogleConfigured } from "@shop/core";

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/** First value of a search param, or undefined. */
export function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * ABSOLUTE Google start URL on the main host (§4.11 step 1), or null when Google is not configured.
 * Must be rendered as a plain <a> so the state cookie lands on the callback's host.
 */
export function googleStartHref(storeSlug: string, next: string): string | null {
  if (!isGoogleConfigured()) return null;
  const origin = getEnv().PUBLIC_WEB_URL.replace(/\/+$/, "");
  return `${origin}/api/oauth/google/start?kind=customer&store=${encodeURIComponent(storeSlug)}&next=${encodeURIComponent(next)}`;
}
