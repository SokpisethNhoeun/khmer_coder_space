import { redirect } from "next/navigation";
import { getStaffUser } from "@shop/core";
import { safeNextPath } from "@shop/core/client";
import { GoogleButton } from "@/components/dashboard/auth/google-button";
import { StaffLoginForm } from "@/components/dashboard/auth/staff-login-form";
import { getStaffSession } from "@/lib/session";

type SearchParams = Promise<{ next?: string | string[]; error?: string | string[] }>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

/** Where a signed-in staff user belongs. Role comes from the DB so a stale cookie never causes a redirect loop. */
async function currentStaffHome(): Promise<string | null> {
  const session = await getStaffSession();
  if (!session) return null;
  try {
    const user = await getStaffUser(session.userId);
    if (!user) return null;
    return user.role === "ADMIN" ? "/admin" : "/dashboard";
  } catch {
    return null;
  }
}

export default async function StaffLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const home = await currentStaffHome();
  if (home) redirect(home);

  const next = safeNextPath(first(sp.next), "");
  const googleError = first(sp.error) === "google";
  // Google is reseller-only: only pass a reseller destination through to the Google flow.
  const resellerNext = /^\/(dashboard|reseller)(\/|\?|$)/.test(next) ? next : "/dashboard";

  return (
    <StaffLoginForm
      next={next || undefined}
      errorMessage={googleError ? "Google sign-in failed. Try again or use your password." : undefined}
      googleSlot={<GoogleButton next={resellerNext} label="Continue with Google" />}
    />
  );
}
