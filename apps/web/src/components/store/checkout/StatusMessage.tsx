import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Icon + title + optional description, centered. Shared by the checkout and pay pages. */
export function StatusMessage({
  icon: Icon,
  title,
  description,
  tone = "default",
  spin = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  tone?: "default" | "success" | "destructive" | "muted";
  spin?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <Icon
        aria-hidden
        className={cn(
          "size-10",
          spin && "animate-spin",
          tone === "success" && "text-emerald-600",
          tone === "destructive" && "text-destructive",
          tone === "muted" && "text-muted-foreground",
          tone === "default" && "text-primary",
        )}
      />
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">{title}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}
