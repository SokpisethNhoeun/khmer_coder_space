import { regenerateDepositPayment } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** POST /api/reseller/deposit-payment — open deposit payment or a fresh one (store must be PENDING_PAYMENT). */
export const POST = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await regenerateDepositPayment(storeId));
});
