import { getDepositStatus } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** GET /api/reseller/deposit-status — store status + latest deposit payment (polled by /reseller/pending). */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await getDepositStatus(storeId));
});
