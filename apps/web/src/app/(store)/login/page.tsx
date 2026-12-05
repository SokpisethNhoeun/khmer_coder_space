import { redirect } from "next/navigation";
import { safeNextPath } from "@shop/core";
import { getCurrentStore, storeHref } from "@/lib/store";
import { getCustomerSession } from "@/lib/session";
import { LoginForm } from "@/components/store/auth/LoginForm";
import { firstParam, googleStartHref, type PageSearchParams } from "@/components/store/auth/server";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: PageSearchParams }) {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  const sp = await searchParams;
  const next = safeNextPath(firstParam(sp.next), "/");
  if (await getCustomerSession(store)) redirect(await storeHref(next));
  return (
    <LoginForm
      next={next}
      googleHref={googleStartHref(store.slug, next)}
      googleError={firstParam(sp.error) === "google"}
    />
  );
}
