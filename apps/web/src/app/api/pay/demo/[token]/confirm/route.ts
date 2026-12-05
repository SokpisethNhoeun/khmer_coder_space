import { z } from "zod";
import { confirmDemoPayment } from "@shop/core";
import { clientIp, handle, json, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

const Params = z.object({ token: z.string().trim().min(10).max(200) });

/** POST /api/pay/demo/[token]/confirm — main host only; idempotent demo confirmation (core validates purpose, expiry, PENDING). */
export const POST = handle<{ token: string }>(async (req, { params }) => {
  await requireMainHost();
  rateLimit(`pay:${clientIp(req)}`, 30, 60_000);
  const { token } = Params.parse(await params);
  return json(await confirmDemoPayment(token));
});
