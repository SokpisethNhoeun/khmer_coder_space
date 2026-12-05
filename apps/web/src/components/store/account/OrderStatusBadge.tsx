import type { OrderStatusName } from "@shop/core/client";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL } from "@/lib/client/format";

type Variant = "default" | "secondary" | "destructive" | "outline";

const VARIANT: Record<OrderStatusName, Variant> = {
  PENDING_PAYMENT: "outline",
  PAID: "secondary",
  PROCESSING: "secondary",
  DELIVERED: "default",
  FAILED: "destructive",
  REFUNDED: "outline",
  EXPIRED: "outline",
  CANCELLED: "outline",
};

/** Order status pill with the shared customer-facing label. */
export function OrderStatusBadge({ status }: { status: OrderStatusName }) {
  return <Badge variant={VARIANT[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}
