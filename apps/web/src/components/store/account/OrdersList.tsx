"use client";

import Link from "next/link";
import type { OrderView } from "@shop/core/client";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, money } from "@/lib/client/format";
import { useStorePath } from "@/lib/client/store-path";
import { BuyAgainLink } from "./BuyAgainLink";
import { DeliveryCode } from "./DeliveryCode";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { OrdersEmpty } from "./OrdersEmpty";

/** Customer order history: table on md+, cards on mobile. Each order links to its checkout/status page. */
export function OrdersList({ orders }: { orders: OrderView[] }) {
  const href = useStorePath();
  if (orders.length === 0) return <OrdersEmpty />;

  const orderHref = (code: string) => href(`/checkout/${encodeURIComponent(code)}`);

  return (
    <>
      <div className="hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Package</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="align-top">
                  <Link href={orderHref(o.code)} className="font-mono text-sm font-semibold text-primary hover:underline">
                    {o.code}
                  </Link>
                  <div className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</div>
                </TableCell>
                <TableCell className="align-top whitespace-normal">
                  <div>{o.productName}</div>
                  <div className="text-xs text-muted-foreground">{o.playerDisplay}</div>
                  {o.status === "DELIVERED" && o.deliveryCode ? <DeliveryCode code={o.deliveryCode} /> : null}
                </TableCell>
                <TableCell className="text-right align-top">{money(o.sellPrice)}</TableCell>
                <TableCell className="align-top">
                  <OrderStatusBadge status={o.status} />
                </TableCell>
                <TableCell className="text-right align-top">
                  <BuyAgainLink order={o} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {orders.map((o) => (
          <Card key={o.id} size="sm">
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Link href={orderHref(o.code)} className="font-mono text-sm font-semibold text-primary hover:underline">
                  {o.code}
                </Link>
                <OrderStatusBadge status={o.status} />
              </div>
              <div>
                <div className="text-sm">{o.productName}</div>
                <div className="text-xs text-muted-foreground">{o.playerDisplay}</div>
              </div>
              {o.status === "DELIVERED" && o.deliveryCode ? <DeliveryCode code={o.deliveryCode} /> : null}
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  {formatDate(o.createdAt)} · <span className="font-semibold text-foreground">{money(o.sellPrice)}</span>
                </div>
                <BuyAgainLink order={o} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
