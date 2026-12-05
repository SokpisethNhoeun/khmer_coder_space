import { notFound, redirect } from "next/navigation";
import { GoogleButton } from "@/components/dashboard/auth/google-button";
import { InlineError } from "@/components/dashboard/reseller/inline-error";
import { ResellerCard } from "@/components/dashboard/reseller/reseller-card";
import { ResellerGoogleForm } from "@/components/dashboard/reseller/reseller-google-form";
import { ResellerSignupForm } from "@/components/dashboard/reseller/reseller-signup-form";
import { requireMainHost } from "@/lib/session";
import { hasResellerSession, publicOrigin, readGoogleSignupProfile } from "../_lib/google-signup";

export const metadata = { title: "Become a reseller" };

type SearchParams = Promise<{ google?: string | string[] }>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

/** /reseller/register (§4.4): Google completion form (?google=1 + signed g_signup cookie) or the email form. */
export default async function ResellerRegisterPage({ searchParams }: { searchParams: SearchParams }) {
  try {
    await requireMainHost();
  } catch {
    notFound();
  }
  if (await hasResellerSession()) redirect("/dashboard");

  const sp = await searchParams;
  const origin = publicOrigin();
  const wantsGoogle = first(sp.google) === "1";
  const profile = wantsGoogle ? await readGoogleSignupProfile() : null;

  if (profile) {
    return (
      <ResellerCard title="Finish your reseller account" description="Tell us about your store. Your name and email come from Google.">
        <ResellerGoogleForm origin={origin} name={profile.name} email={profile.email} />
      </ResellerCard>
    );
  }

  return (
    <ResellerCard
      title="Become a reseller"
      description="Open your own game top-up store with a one-time deposit."
      footer={
        <span>
          Already a reseller?{" "}
          <a href="/staff/login" className="underline underline-offset-4">
            Log in
          </a>
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {wantsGoogle ? <InlineError message="Google sign-up expired. Please continue with Google again." /> : null}
        <ResellerSignupForm origin={origin} googleSlot={<GoogleButton next="/dashboard" label="Continue with Google" />} />
      </div>
    </ResellerCard>
  );
}
