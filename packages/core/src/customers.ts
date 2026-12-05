import type { AccountView, CustomerDTO, SavedIds } from "./types";
/** Store-scoped login; UNAUTHORIZED on any mismatch (dummy-hash timing). */
export async function loginCustomer(storeId: string, email: string, password: string): Promise<CustomerDTO> { throw new Error("NOT_IMPLEMENTED"); }
/** Customer only if it belongs to storeId; else null. */
export async function getCustomer(storeId: string, customerId: string): Promise<CustomerDTO | null> { throw new Error("NOT_IMPLEMENTED"); }
/** Google-only customers add a password (INVALID_STATE if one exists). */
export async function setCustomerPassword(customerId: string, input: { password: string }): Promise<CustomerDTO> { throw new Error("NOT_IMPLEMENTED"); }
/** Account page (masked email). */
export async function getAccount(customerId: string): Promise<AccountView> { throw new Error("NOT_IMPLEMENTED"); }
/** Saved player ids per game slug. */
export async function getSavedIds(customerId: string): Promise<SavedIds> { throw new Error("NOT_IMPLEMENTED"); }
/** Remember ids for a game. */
export async function saveGameIds(customerId: string, gameSlug: string, ids: { playerId?: string; zoneId?: string; server?: string }): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }

