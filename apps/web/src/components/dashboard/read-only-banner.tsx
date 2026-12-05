import { Lock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { StoreStatusName } from "@shop/core/client";

const MESSAGES: Partial<Record<StoreStatusName, { title: string; text: string }>> = {
  SUSPENDED: {
    title: "Store suspended",
    text: "Your store is suspended by the admin. The dashboard is read-only; you can still withdraw your earnings.",
  },
  CLOSING: {
    title: "Store closing",
    text: "Your close request is being processed. The dashboard is read-only; you can still withdraw your earnings.",
  },
  CLOSED: {
    title: "Store closed",
    text: "Your store is closed. The dashboard is read-only; you can still withdraw your earnings.",
  },
};

/** Banner shown above every dashboard page when the store is not ACTIVE. */
export function ReadOnlyBanner({ status }: { status: StoreStatusName }) {
  const m = MESSAGES[status];
  if (!m) return null;
  return (
    <Alert>
      <Lock />
      <AlertTitle>{m.title}</AlertTitle>
      <AlertDescription>{m.text}</AlertDescription>
    </Alert>
  );
}
