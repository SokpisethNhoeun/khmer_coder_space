import { getStoreBySlug, listOrders, OrderListQuery } from "@shop/core";
import { handle, json, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** GET /api/admin/orders?status=&storeSlug=&limit= — staff order list (unknown store slug → empty list). */
export const GET = handle(async (req) => {
  await requireAdmin();
  const { status, storeSlug, limit } = parseQuery(req, OrderListQuery);
  let storeId: string | undefined;
  if (storeSlug) {
    const store = await getStoreBySlug(storeSlug);
    if (!store) return json([]);
    storeId = store.id;
  }
  return json(await listOrders({ storeId, status, limit: limit ?? 100 }));
});
