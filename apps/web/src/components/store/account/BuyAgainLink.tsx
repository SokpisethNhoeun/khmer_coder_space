"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { OrderView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";

/** "Buy again" → game page with the package preselected. Renders nothing without a game slug. */
export function BuyAgainLink({ order }: { order: Pick<OrderView, "gameSlug" | "productId"> }) {
  const href = useStorePath();
  if (!order.gameSlug) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link href={href(`/game/${order.gameSlug}?package=${encodeURIComponent(order.productId)}`)} />}
    >
      <RotateCcw className="size-3.5" />
      Buy again
    </Button>
  );
}
