"use client";
import { useEffect, useRef } from "react";
import { safeNextPath, withStoreBase } from "@shop/core/client";
import { apiPost } from "@/lib/client/fetcher";
import { Spinner } from "@/components/ui/spinner";

/**
 * Exchanges the Google SSO token for this store's customer cookie (POST /api/customer/sso — the fetcher adds
 * /s/<slug> from window.location), then does a full page load to base + next so the shell sees the session.
 */
export function SsoClient({ base, token, next }: { base: string; token: string; next: string }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const fail = () => window.location.replace(withStoreBase(base, "/login?error=google"));
    if (!token) {
      fail();
      return;
    }
    apiPost<{ ok: true }>("/api/customer/sso", { token }, { silent: true })
      .then(() => window.location.replace(withStoreBase(base, safeNextPath(next))))
      .catch(fail);
  }, [base, token, next]);

  return (
    <div className="flex min-h-svh items-center justify-center gap-2 text-sm text-muted-foreground">
      <Spinner />
      Signing you in…
    </div>
  );
}
