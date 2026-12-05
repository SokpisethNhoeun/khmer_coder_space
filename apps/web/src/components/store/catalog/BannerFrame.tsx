import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared banner card frame: 1px border, rounded-lg, text left + media right. */
export function BannerFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-card flex min-h-40 items-center gap-4 rounded-lg border p-4 sm:min-h-48 sm:p-6", className)}>
      {children}
    </div>
  );
}
