import type { DbClient } from "./internal-types";
import type { EmailType } from "./types";
export type NotifyInput = { target: "ADMIN" | "STORE_OWNER" | "CUSTOMER"; type: EmailType; storeId?: string; customerId?: string; data: Record<string, string> };
/** Resolve recipient + white-label sender, render template, insert Notification (use `tx` inside business transactions). Skip when no email.
 *  `data` keys per type = EMAIL_DATA_KEYS (types.ts). HELP_REQUEST goes to ADMIN (main store) or STORE_OWNER (reseller store). */
export async function notify(n: NotifyInput, tx?: DbClient): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** One BROADCAST per customer of the store with an email (max 200). Returns count. */
export async function enqueueBroadcast(storeId: string, subject: string, text: string): Promise<number> { throw new Error("NOT_IMPLEMENTED"); }
/** Worker: claim (FOR UPDATE SKIP LOCKED) ≤ limit unsent rows with attempts < 5, send, set sentAt. */
export async function sendPendingEmails(limit?: number): Promise<number> { throw new Error("NOT_IMPLEMENTED"); }

