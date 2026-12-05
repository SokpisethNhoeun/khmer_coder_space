import { z } from "zod";
import { listResellers, STORE_STATUSES } from "@shop/core";
import { handle, json, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

const ResellerListQuery = z.object({
  status: z.enum(STORE_STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
});

/** GET /api/admin/resellers?status=&search= — admin reseller list. */
export const GET = handle(async (req) => {
  await requireAdmin();
  const { status, search } = parseQuery(req, ResellerListQuery);
  return json(await listResellers({ status, search: search || undefined }));
});
