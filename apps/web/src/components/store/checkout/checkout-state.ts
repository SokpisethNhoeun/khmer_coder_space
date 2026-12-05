import type { OrderStatusName, PaymentStatusName } from "@shop/core/client";

export type CheckoutState =
  | "waiting"
  | "delivering"
  | "delivered"
  | "failed"
  | "expired"
  | "refunded"
  | "cancelled";

const FINAL_ORDER: readonly OrderStatusName[] = ["DELIVERED", "FAILED", "REFUNDED", "EXPIRED", "CANCELLED"];

/** Polling stops once the order or the payment reached a final state. */
export function isFinal(orderStatus: OrderStatusName, paymentStatus: PaymentStatusName | null): boolean {
  return FINAL_ORDER.includes(orderStatus) || paymentStatus === "EXPIRED";
}

/** Which panel to show. `timedOut` = the local countdown hit 0 while the payment was still pending. */
export function deriveState(
  orderStatus: OrderStatusName,
  paymentStatus: PaymentStatusName | null,
  timedOut: boolean,
): CheckoutState {
  switch (orderStatus) {
    case "DELIVERED":
      return "delivered";
    case "FAILED":
      return "failed";
    case "REFUNDED":
      return "refunded";
    case "CANCELLED":
      return "cancelled";
    case "EXPIRED":
      return "expired";
    case "PAID":
    case "PROCESSING":
      return "delivering";
    case "PENDING_PAYMENT":
      if (paymentStatus === "PAID") return "delivering";
      if (paymentStatus === "EXPIRED" || timedOut) return "expired";
      return "waiting";
  }
}
