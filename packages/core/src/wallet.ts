import type { WalletView, WithdrawalStatusName, WithdrawalView } from "./types";
/** Both balances + last 100 ledger entries. */
export async function getWallet(storeId: string): Promise<WalletView> { throw new Error("NOT_IMPLEMENTED"); }
/** EARNINGS only; ≥ min; updateMany gte debit + ledger + email in one tx. */
export async function requestWithdrawal(storeId: string, input: { amount: string; method: string; accountInfo: string }): Promise<WithdrawalView> { throw new Error("NOT_IMPLEMENTED"); }
/** confirmSlug = slug; ACTIVE → CLOSING + DEPOSIT withdrawal + debit. */
export async function requestStoreClose(storeId: string, input: { method: string; accountInfo: string; confirmSlug: string }): Promise<WithdrawalView> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin list (or a store's own). */
export async function listWithdrawals(filter?: { storeId?: string; status?: WithdrawalStatusName }): Promise<WithdrawalView[]> { throw new Error("NOT_IMPLEMENTED"); }
/** PENDING → PAID; DEPOSIT → store CLOSED. */
export async function markWithdrawalPaid(id: string, note?: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** PENDING → REJECTED + reversal (+ACTIVE for DEPOSIT). */
export async function rejectWithdrawal(id: string, note: string): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }

