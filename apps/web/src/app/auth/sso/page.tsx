import { Store } from "lucide-react";
import { safeNextPath } from "@shop/core";
import { getCurrentStore, getStoreBase } from "@/lib/store";
import { SsoClient } from "@/components/store/auth/SsoClient";
import { firstParam, type PageSearchParams } from "@/components/store/auth/server";

export const metadata = { title: "Signing in" };

/** Google SSO return page (outside the store shell): posts the token, then full-loads base + next. */
export default async function SsoPage({ searchParams }: { searchParams: PageSearchParams }) {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
        <Store className="size-5" />
        Store unavailable
      </div>
    );
  }
  const sp = await searchParams;
  const token = (firstParam(sp.token) ?? "").slice(0, 200);
  const next = safeNextPath(firstParam(sp.next), "/");
  const base = await getStoreBase();
  return <SsoClient base={base} token={token} next={next} />;
}
