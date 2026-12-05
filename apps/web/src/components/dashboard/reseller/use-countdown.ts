"use client";

import { useCallback, useEffect, useState } from "react";

/** Seconds countdown (e.g. 60 s resend cooldown). `restart(seconds)` starts it again. */
export function useSecondsCountdown(initialSeconds: number) {
  const [seconds, setSeconds] = useState(initialSeconds);
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => Math.max(s - 1, 0)), 1000);
    return () => clearTimeout(t);
  }, [seconds]);
  const restart = useCallback((next: number) => setSeconds(Math.max(0, Math.min(Math.ceil(next), 3600))), []);
  return { seconds, restart };
}

/** Whole seconds left until an ISO timestamp (0 when passed or missing); re-renders every second. */
export function useSecondsUntil(iso: string | null | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!iso) return 0;
  const end = new Date(iso).getTime();
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, Math.ceil((end - now) / 1000));
}

/** 125 → "2:05". */
export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
