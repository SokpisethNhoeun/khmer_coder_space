import { getWallet } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** GET /api/reseller/wallet — deposit + earnings balances and the last ledger entries. */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await getWallet(storeId));
});
