import type { ResellerPriceRow } from "@shop/core/client";
import { fromCents, toCents } from "@/components/dashboard/money";

/** Live profit for a draft price (integer cents); null when the draft is not a money string. */
export function draftProfit(row: ResellerPriceRow, draft: string): string | null {
  const price = toCents(draft);
  const base = toCents(row.basePrice);
  if (price === null || base === null) return null;
  return fromCents(price - base);
}

/** Inline error for a draft price (min ≤ price ≤ max, compared as integer cents); null when valid. */
export function priceError(row: ResellerPriceRow, draft: string): string | null {
  const price = toCents(draft);
  if (price === null) return "Enter an amount like 1.50";
  const min = toCents(row.minPrice);
  const max = toCents(row.maxPrice);
  if (min !== null && price < min) return `Minimum is $${row.minPrice}`;
  if (max !== null && price > max) return `Maximum is $${row.maxPrice}`;
  return null;
}
