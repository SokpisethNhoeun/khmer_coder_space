/**
 * Client-safe integer-cents helpers for money strings ("1.65"). No float math on money:
 * strings are split on "." and parsed as integers.
 */
const MONEY_RE = /^(\d{1,9})(?:\.(\d{1,2}))?$/;

export function isMoneyString(s: string): boolean {
  return MONEY_RE.test(s.trim());
}

/** "1.65" → 165, "2" → 200, "0.5" → 50. null when not a valid money string. */
export function toCents(s: string): number | null {
  const m = MONEY_RE.exec(s.trim());
  if (!m) return null;
  const whole = parseInt(m[1], 10);
  const frac = parseInt((m[2] ?? "").padEnd(2, "0"), 10);
  return whole * 100 + frac;
}

/** 165 → "1.65", -15 → "-0.15". */
export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${frac}`;
}
