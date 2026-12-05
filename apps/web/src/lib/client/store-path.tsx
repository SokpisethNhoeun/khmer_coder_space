"use client";
/**
 * Store base path for client components (§2 path-based stores). StoreShell wraps the storefront in
 * <StoreBaseProvider base={await getStoreBase()}>. Outside a store (admin, dashboard, pay page) the base is "".
 */
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { withStoreBase } from "@shop/core/client";

const StoreBaseContext = createContext("");

export function StoreBaseProvider({ base, children }: { base: string; children: ReactNode }) {
  return <StoreBaseContext.Provider value={base}>{children}</StoreBaseContext.Provider>;
}

/** "" or "/s/<slug>". */
export function useStoreBase(): string {
  return useContext(StoreBaseContext);
}

/** href("/game/mlbb") → "/s/demo/game/mlbb" on path stores. Use for <Link href>, router.push/replace and chat chips. */
export function useStorePath(): (path: string) => string {
  const base = useStoreBase();
  return useCallback((path: string) => withStoreBase(base, path), [base]);
}
