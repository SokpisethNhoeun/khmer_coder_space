/**
 * Tiny in-memory TTL cache for read-only, store-scoped data used by the fast path and suggest_replies.
 * - Default TTL 30 s, at most MAX_ENTRIES entries (oldest evicted first).
 * - Concurrent loads of the same key share one promise; failed loads are never cached.
 * - Keys always include the storeId (no cross-store leaks). Never cache per-customer data (orders).
 */
import { findGameByText, getCatalog, type CatalogGame } from "@shop/core";

const DEFAULT_TTL_MS = 30_000;
const MAX_ENTRIES = 500;

type Entry = { expiresAt: number; value: Promise<unknown> };

const store = new Map<string, Entry>();

function evictOverflow(): void {
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next();
    if (oldest.done) return;
    store.delete(oldest.value);
  }
}

/** Return the cached value for `key`, or load it with `fn` and keep it for `ttlMs` (max 30 s is the norm). */
export async function cached<T>(key: string, fn: () => Promise<T>, ttlMs = DEFAULT_TTL_MS): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>;
  if (hit) store.delete(key);

  const value = fn();
  const entry: Entry = { expiresAt: now + Math.max(0, ttlMs), value };
  store.set(key, entry);
  evictOverflow();
  value.catch(() => {
    if (store.get(key) === entry) store.delete(key);
  });
  return value;
}

/** Drop every cached entry (or only those whose key starts with `prefix`). */
export function clearCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

/** Customer-facing catalog of a store (store prices, never base prices). */
export function cachedCatalog(storeId: string): Promise<CatalogGame[]> {
  return cached(`catalog:${storeId}`, () => getCatalog(storeId));
}

/** Game matched by name/alias in free text ("price ml"), at this store's prices, or null. */
export function cachedGameByText(storeId: string, text: string): Promise<CatalogGame | null> {
  const norm = text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 200);
  return cached(`game:${storeId}:${norm}`, () => findGameByText(storeId, norm));
}

/** Active package ids sold at this store (for validating buy:<productId> actions). */
export async function cachedProductIds(storeId: string): Promise<Set<string>> {
  const games = await cachedCatalog(storeId);
  const ids = new Set<string>();
  for (const g of games) for (const p of g.packages) ids.add(p.id);
  return ids;
}
