import { Store } from "lucide-react";

/** Shown when the store is missing or not ACTIVE (PENDING_PAYMENT / SUSPENDED / CLOSING / CLOSED). */
export function StoreUnavailable({ name }: { name?: string }) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="max-w-sm rounded-lg border p-6 text-center">
        <Store className="text-muted-foreground mx-auto size-6" />
        <h1 className="mt-3 text-2xl font-semibold">Store unavailable</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          {name ? `${name} is not taking orders right now.` : "This store does not exist or is not open."} Please check back later.
        </p>
      </div>
    </div>
  );
}
