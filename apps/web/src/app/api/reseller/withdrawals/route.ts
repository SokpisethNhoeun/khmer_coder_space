import { listWithdrawals, requestWithdrawal, WithdrawalInput } from "@shop/core";
import { handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireReseller } from "@/lib/session";

/** GET /api/reseller/withdrawals — own withdrawals (EARNINGS + DEPOSIT refunds). */
export const GET = handle(async () => {
  const { storeId } = await requireReseller();
  return json(await listWithdrawals({ storeId }));
});

/**
 * POST /api/reseller/withdrawals — withdraw EARNINGS. Allowed in any store status (§4.6: earnings stay
 * withdrawable while CLOSING/CLOSED/SUSPENDED), so this uses requireReseller(), not the writable guard.
 */
export const POST = handle(async (req) => {
  const { userId, storeId } = await requireReseller();
  rateLimit(`withdraw:${userId}`, 5, 60_000);
  const body = await parseJson(req, WithdrawalInput);
  const w = await requestWithdrawal(storeId, body);
  return json(w, 201);
});
