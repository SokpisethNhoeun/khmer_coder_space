import { CreateOrderInput, createOrder, listCustomerOrders } from "@shop/core";
import { handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireCustomer, requireStore } from "@/lib/session";

/** POST /api/orders — create Order(PENDING_PAYMENT) + Payment for the logged-in customer of this store. */
export const POST = handle(async (req) => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  rateLimit(`order:${s.customerId}`, 10, 60_000);
  const body = await parseJson(req, CreateOrderInput);
  return json(await createOrder(store.id, s.customerId, body));
});

/** GET /api/orders — the customer's own recent orders. */
export const GET = handle(async () => {
  const store = await requireStore();
  const s = await requireCustomer(store);
  const orders = await listCustomerOrders(s.customerId);
  return json({ orders });
});
