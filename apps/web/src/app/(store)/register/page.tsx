import { redirect } from "next/navigation";
import { safeNextPath } from "@shop/core";
import { getCurrentStore, storeHref } from "@/lib/store";
import { getCustomerSession } from "@/lib/session";
import { RegisterForm } from "@/components/store/auth/RegisterForm";
import { firstParam, googleStartHref, type PageSearchParams } from "@/components/store/auth/server";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: PageSearchParams }) {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  const sp = await searchParams;
  const next = safeNextPath(firstParam(sp.next), "/");
  if (await getCustomerSession(store)) redirect(await storeHref(next));
  return <RegisterForm next={next} googleHref={googleStartHref(store.slug, next)} />;
}
