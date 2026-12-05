import {
  getEnv,
  getStoreById,
  getWallet,
  listOrders,
  salesByDay,
  salesSummary,
  storeBaseUrl,
} from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** GET /api/reseller/overview — own store, balances, sales, recent orders, public store URL. */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  const scope = { storeId };
  const [store, wallet, today, week, days, recentOrders] = await Promise.all([
    getStoreById(storeId),
    getWallet(storeId),
    salesSummary(scope, "today"),
    salesSummary(scope, "7d"),
    salesByDay(scope, 7),
    listOrders({ storeId, limit: 5 }),
  ]);
  return json({
    store,
    wallet: { depositBalance: wallet.depositBalance, earningsBalance: wallet.earningsBalance },
    today,
    week,
    days,
    recentOrders,
    storeUrl: storeBaseUrl(store.slug, getEnv().PUBLIC_WEB_URL),
  });
});
