import { safeNextPath } from "@shop/core";
import { getCurrentStore } from "@/lib/store";
import { VerifyForm } from "@/components/store/auth/VerifyForm";
import { firstParam, type PageSearchParams } from "@/components/store/auth/server";

export const metadata = { title: "Verify your email" };

export default async function RegisterVerifyPage({ searchParams }: { searchParams: PageSearchParams }) {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  const sp = await searchParams;
  const id = firstParam(sp.id)?.trim();
  const otpId = id && id.length <= 64 ? id : null;
  const email = (firstParam(sp.email) ?? "").trim().slice(0, 254);
  const next = safeNextPath(firstParam(sp.next), "/");
  return <VerifyForm otpId={otpId} email={email} next={next} />;
}
