import { listOrders, OrderListQuery } from "@shop/core";
import { handle, json, parseQuery } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** GET /api/reseller/orders?status=&limit= — own store's orders (staff fields). storeSlug is ignored: scope = session store. */
export const GET = handle(async (req) => {
  const { storeId } = await requireReseller();
  const { status, limit } = parseQuery(req, OrderListQuery);
  return json(await listOrders({ storeId, status, limit: limit ?? 100 }));
});
