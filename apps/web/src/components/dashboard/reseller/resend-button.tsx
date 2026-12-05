"use client";

import { RotateCw } from "lucide-react";
import { LoadingButton } from "@/components/ui/loading-button";

/** "Resend code" with the remaining cooldown in the label. */
export function ResendButton({ seconds, loading, onResend }: { seconds: number; loading: boolean; onResend: () => void }) {
  return (
    <LoadingButton
      type="button"
      variant="outline"
      loading={loading}
      loadingLabel="Sending a new code"
      disabled={seconds > 0}
      onClick={onResend}
    >
      <RotateCw className="size-4" />
      {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
    </LoadingButton>
  );
}
