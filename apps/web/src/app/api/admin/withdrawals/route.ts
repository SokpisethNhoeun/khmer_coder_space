import { z } from "zod";
import { listWithdrawals, WITHDRAWAL_STATUSES } from "@shop/core";
import { handle, json, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

const WithdrawalListQuery = z.object({ status: z.enum(WITHDRAWAL_STATUSES).optional() });

/** GET /api/admin/withdrawals?status= — all stores' withdrawals. */
export const GET = handle(async (req) => {
  await requireAdmin();
  const { status } = parseQuery(req, WithdrawalListQuery);
  return json(await listWithdrawals({ status }));
});
