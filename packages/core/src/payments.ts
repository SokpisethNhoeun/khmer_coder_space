import type { OrderStatusName, PaymentStatusName, PayPageView } from "./types";
/** Polling; every given scope field must match (customerId owns the order / storeId owns the payment). */
export async function getPaymentStatus(paymentId: string, scope: { customerId?: string; storeId?: string }): Promise<{ status: PaymentStatusName; orderStatus?: OrderStatusName }> { throw new Error("NOT_IMPLEMENTED"); }
/** Pay page data (merchantName from Settings). NOT_FOUND. */
export async function getPaymentByToken(token: string): Promise<PayPageView> { throw new Error("NOT_IMPLEMENTED"); }
/** Idempotent conditional confirm (see §4.2 step 7, §4.4 step 4). PAYMENT_EXPIRED. */
export async function confirmDemoPayment(token: string): Promise<PayPageView> { throw new Error("NOT_IMPLEMENTED"); }

