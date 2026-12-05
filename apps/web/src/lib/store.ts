import { cache } from "react";
import { headers } from "next/headers";
import { getStoreBySlug, withStoreBase, type StorePublic } from "@shop/core";

/** Slug set by src/proxy.ts ("main" or the reseller subdomain). The proxy overwrites any client value. */
export async function getStoreSlug(): Promise<string> {
  const h = await headers();
  return h.get("x-store-slug") ?? "main";
}

export async function isMainHost(): Promise<boolean> {
  return (await getStoreSlug()) === "main";
}

/** "" (main store, subdomain stores) or "/s/<slug>" (path-based store, set by src/proxy.ts). */
export async function getStoreBase(): Promise<string> {
  const h = await headers();
  return h.get("x-store-base") ?? "";
}

/** Store-relative path → path for the current store ("/game/mlbb" → "/s/demo/game/mlbb"). Use for links AND redirect(). */
export async function storeHref(path: string): Promise<string> {
  return withStoreBase(await getStoreBase(), path);
}

/** Store for the current host (any status), or null if it does not exist. Cached per request. */
export const getCurrentStore = cache(async (): Promise<StorePublic | null> => {
  const slug = await getStoreSlug();
  return getStoreBySlug(slug);
});
