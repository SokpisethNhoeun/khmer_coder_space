/**
 * Typed browser fetch for our own JSON route handlers.
 * Errors come back as `{ error: { code, message } }`; they are shown with sileo.error and re-thrown as FetchError.
 * Client-safe: imports nothing from "@shop/core" (server) — only "@shop/core/client".
 * Path-based stores: on a page under /s/<slug>/…, "/api/…" is sent as "/s/<slug>/api/…" so the proxy resolves the right store.
 */
import { sileo } from "sileo";
import { parseStorePath, type ErrorCode } from "@shop/core/client";

/** Prefix our own /api calls with the current page's store base (/s/<slug>); unchanged everywhere else. */
function withPageStoreBase(url: string): string {
  if (typeof window === "undefined" || !url.startsWith("/api/")) return url;
  const p = parseStorePath(window.location.pathname);
  return p ? `${p.base}${url}` : url;
}

export class FetchError extends Error {
  constructor(
    public code: ErrorCode | "NETWORK" | "UNKNOWN",
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "FetchError";
  }
}

export type FetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Do not show a toast on error (caller handles it). Default false. */
  silent?: boolean;
};

type ErrorBody = { error?: { code?: string; message?: string } };

function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

export async function fetcher<T>(url: string, opts: FetchOptions = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  let res: Response;
  try {
    // ngrok-skip-browser-warning: API calls never get ngrok's free-plan interstitial page (B.5).
    const base = { accept: "application/json", "ngrok-skip-browser-warning": "1" };
    res = await fetch(withPageStoreBase(url), {
      method,
      headers: opts.body === undefined ? base : { ...base, "content-type": "application/json" },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (e) {
    if (isAbort(e)) throw e;
    const err = new FetchError("NETWORK", "Network error — check your connection", 0);
    if (!opts.silent) sileo.error({ title: err.message });
    throw err;
  }

  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const body = (data ?? {}) as ErrorBody;
    const code = (body.error?.code as ErrorCode | undefined) ?? "UNKNOWN";
    const message = body.error?.message ?? "Something went wrong";
    const err = new FetchError(code, message, res.status);
    if (!opts.silent) sileo.error({ title: message });
    throw err;
  }
  return data as T;
}

export const apiGet = <T>(url: string, opts?: Omit<FetchOptions, "method" | "body">) =>
  fetcher<T>(url, { ...opts, method: "GET" });

export const apiPost = <T>(url: string, body: unknown = {}, opts?: Omit<FetchOptions, "method" | "body">) =>
  fetcher<T>(url, { ...opts, method: "POST", body });
