import type { OrderView } from "@shop/core/client";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL, money } from "@/lib/client/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="min-w-0 text-right font-semibold break-words">{children}</span>
    </div>
  );
}

/** Order code, product, player, amount and status. */
export function OrderSummary({ order }: { order: OrderView }) {
  return (
    <div className="flex flex-col gap-2">
      <Row label="Order">{order.code}</Row>
      <Row label="Product">{order.productName}</Row>
      <Row label="Player">{order.playerDisplay}</Row>
      <Row label="Amount">{money(order.sellPrice)}</Row>
      <Row label="Status">
        <Badge variant="outline">{ORDER_STATUS_LABEL[order.status]}</Badge>
      </Row>
    </div>
  );
}
