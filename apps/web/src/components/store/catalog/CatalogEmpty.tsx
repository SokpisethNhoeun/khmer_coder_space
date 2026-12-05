import type { ReactNode } from "react";

/** Empty state = one muted line + one action (§1.2). */
export function CatalogEmpty({ message, action }: { message: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border p-6">
      <p className="text-muted-foreground text-sm">{message}</p>
      {action}
    </div>
  );
}
