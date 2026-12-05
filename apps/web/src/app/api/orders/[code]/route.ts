import { z } from "zod";
import { AppError, getOrderForCustomer } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

const Params = z.object({ code: z.string().trim().min(1).max(40) });

/** GET /api/orders/[code] — own order (customer view) + payment, scoped to the current store. */
export const GET = handle<{ code: string }>(async (_req, { params }) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  const { code } = Params.parse(await params);
  const order = await getOrderForCustomer(s.customerId, code);
  if (order.storeId !== store.id) throw new AppError("NOT_FOUND", "Order not found", 404);
  return json(order);
});
