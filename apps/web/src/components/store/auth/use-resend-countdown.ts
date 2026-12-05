"use client";
import { useCallback, useEffect, useState } from "react";

export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Normalizes a server `resendAfter` into whole seconds to wait.
 * Accepts seconds (e.g. 60), an epoch timestamp in ms, or an epoch timestamp in seconds.
 */
export function toCooldownSeconds(resendAfter: number | null | undefined): number {
  if (typeof resendAfter !== "number" || !Number.isFinite(resendAfter) || resendAfter <= 0) {
    return RESEND_COOLDOWN_SECONDS;
  }
  const now = Date.now();
  let secs: number;
  if (resendAfter > 1e12) secs = Math.ceil((resendAfter - now) / 1000);
  else if (resendAfter > 1e9) secs = Math.ceil(resendAfter - now / 1000);
  else secs = Math.ceil(resendAfter);
  return Math.min(Math.max(secs, 0), 3600);
}

/** Countdown that starts at 60 s on mount; call `restart(resendAfter)` after each resend. */
export function useResendCountdown(initialSeconds = RESEND_COOLDOWN_SECONDS) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => Math.max(s - 1, 0)), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const restart = useCallback((resendAfter?: number | null) => {
    setSeconds(toCooldownSeconds(resendAfter));
  }, []);

  return { seconds, canResend: seconds <= 0, restart };
}
