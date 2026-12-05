"use client";
import { RotateCw } from "lucide-react";
import { LoadingButton } from "@/components/ui/loading-button";

/** "Resend code" link-style button, disabled while the countdown runs. */
export function ResendButton({
  seconds,
  loading,
  onResend,
}: {
  seconds: number;
  loading: boolean;
  onResend: () => void;
}) {
  return (
    <LoadingButton
      type="button"
      variant="ghost"
      size="sm"
      loading={loading}
      disabled={seconds > 0}
      onClick={onResend}
    >
      <RotateCw className="size-4" />
      {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
    </LoadingButton>
  );
}
