import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { StaffShell } from "@/components/layout/staff-shell";
import { ReadOnlyBanner } from "@/components/dashboard/read-only-banner";
import { getResellerContext } from "./_lib/reseller";

export const metadata: Metadata = {
  title: "Reseller dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await getResellerContext();
  if (ctx.store.status === "PENDING_PAYMENT") redirect("/reseller/pending");

  return (
    <StaffShell
      area="reseller"
      title={ctx.store.name}
      user={{ name: ctx.user.name, email: ctx.user.email }}
      banner={ctx.readOnly ? <ReadOnlyBanner status={ctx.store.status} /> : undefined}
    >
      {children}
    </StaffShell>
  );
}
