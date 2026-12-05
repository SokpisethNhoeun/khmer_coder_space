import type { ReactNode } from "react";
import type { Metadata } from "next";
import { FloatingThemeToggle } from "@/components/themes/floating-theme-toggle";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

/** Simple centered auth layout for /staff/** (§1.2 minimal). */
export default function StaffAuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-muted/40 p-4 md:p-8">
      <FloatingThemeToggle />
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
