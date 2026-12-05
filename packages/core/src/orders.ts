import type { CreateOrderInput, OrderStatusName, OrderView, PaymentView } from "./types";
/** ACTIVE store; preset validation; Order(PENDING_PAYMENT) + Payment(ORDER, +10 min); snapshot prices; profit 0 on main; saves ids. */
export async function createOrder(storeId: string, customerId: string, input: CreateOrderInput): Promise<{ order: OrderView; payment: PaymentView }> { throw new Error("NOT_IMPLEMENTED"); }
/** Own order by code (customer view) + payment. */
export async function getOrderForCustomer(customerId: string, code: string): Promise<OrderView & { payment: PaymentView | null }> { throw new Error("NOT_IMPLEMENTED"); }
/** Own recent orders (default 20). */
export async function listCustomerOrders(customerId: string, limit?: number): Promise<OrderView[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Staff list (staff fields). */
export async function listOrders(filter: { storeId?: string; status?: OrderStatusName; limit?: number }): Promise<OrderView[]> { throw new Error("NOT_IMPLEMENTED"); }
/** PAID/PROCESSING → DELIVERED; PROFIT once; emails. */
export async function markDelivered(orderId: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** → FAILED + reason; emails; no profit. */
export async function markFailed(orderId: string, reason: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** FAILED → REFUNDED. */
export async function markRefunded(orderId: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** Worker: demo deliveries; returns count. */
export async function processDemoDeliveries(): Promise<number> { throw new Error("NOT_IMPLEMENTED"); }
/** Worker: expire stale payments/orders; returns count. */
export async function expireStale(): Promise<number> { throw new Error("NOT_IMPLEMENTED"); }

