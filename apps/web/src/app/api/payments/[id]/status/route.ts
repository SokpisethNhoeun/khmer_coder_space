import { z } from "zod";
import { Id, getPaymentStatus } from "@shop/core";
import { handle, json } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

const Params = z.object({ id: Id });

/** GET /api/payments/[id]/status — polling; scoped to the customer and the current store. */
export const GET = handle<{ id: string }>(async (_req, { params }) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  const { id } = Params.parse(await params);
  return json(await getPaymentStatus(id, { customerId: s.customerId, storeId: store.id }));
});
