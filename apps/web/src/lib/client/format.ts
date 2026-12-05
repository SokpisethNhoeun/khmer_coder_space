/** Display helpers shared by storefront client + server components. No float math on money. */
import type { OrderStatusName } from "@shop/core/client";

/** Money strings are displayed as-is ("1.65" → "$1.65"). */
export function money(amount: string): string {
  return `$${amount}`;
}

/** Money string → number for CHART AXES ONLY (Recharts needs numbers). Never use it for display, sums or comparisons. */
export function chartValue(s: string): number {
  return Number(s);
}

export const ORDER_STATUS_LABEL: Record<OrderStatusName, string> = {
  PENDING_PAYMENT: "Waiting for payment",
  PAID: "Paid",
  PROCESSING: "Processing",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

/** Up to two initials from a name, e.g. "Mobile Legends" → "ML". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}
