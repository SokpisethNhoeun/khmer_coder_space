import { notFound } from "next/navigation";
import { z } from "zod";
import { ResellerVerifyForm } from "@/components/dashboard/reseller/reseller-verify-form";
import { requireMainHost } from "@/lib/session";

export const metadata = { title: "Verify your email" };

type SearchParams = Promise<{ otp?: string | string[] }>;

const OtpParam = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);

/** /reseller/register/verify?otp=… (§4.4). */
export default async function ResellerVerifyPage({ searchParams }: { searchParams: SearchParams }) {
  try {
    await requireMainHost();
  } catch {
    notFound();
  }
  const sp = await searchParams;
  const parsed = OtpParam.safeParse(Array.isArray(sp.otp) ? sp.otp[0] : sp.otp);
  return <ResellerVerifyForm otpId={parsed.success ? parsed.data : null} />;
}
