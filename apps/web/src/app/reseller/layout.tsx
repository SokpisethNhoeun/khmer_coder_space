import type { ReactNode } from "react";
import type { Metadata } from "next";
import { FloatingThemeToggle } from "@/components/themes/floating-theme-toggle";

export const metadata: Metadata = { title: "Become a reseller", robots: { index: false, follow: false } };

/** Simple centered layout for /reseller/** (§1.2 minimal). */
export default function ResellerLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-muted/40 p-4 md:p-8">
      <FloatingThemeToggle />
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
