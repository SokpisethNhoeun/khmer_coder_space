import type { StoreOwnerView } from "./types";
import type { BrandingInput, DepositStatusView, PaymentView, ResellerPriceRow, ResellerRegisterInput, ResellerRow, ResellerUpgradeInput, StoreStatusName } from "./types";
/** Regex + reserved + taken. */
export async function checkSlug(slug: string): Promise<{ available: boolean; reason?: string }> { throw new Error("NOT_IMPLEMENTED"); }
/** ONE tx: User(RESELLER, emailVerifiedAt, googleSub?) + Store(PENDING_PAYMENT) + Wallet(0,0) + Payment(RESELLER_DEPOSIT, +30 min). EMAIL_TAKEN / SLUG_TAKEN. Needs passwordHash or googleSub. */
export async function registerReseller(input: ResellerRegisterInput & { googleSub?: string }): Promise<{ userId: string; storeId: string; payment: PaymentView }> { throw new Error("NOT_IMPLEMENTED"); }
/** §4.13: main-store customer → reseller (name/email/googleSub from the customer row; password required unless googleSub). */
export async function upgradeCustomerToReseller(customerId: string, input: ResellerUpgradeInput): Promise<{ userId: string; storeId: string; payment: PaymentView }> { throw new Error("NOT_IMPLEMENTED"); }
/** Open deposit payment or a new one (store must be PENDING_PAYMENT). */
export async function regenerateDepositPayment(storeId: string): Promise<PaymentView> { throw new Error("NOT_IMPLEMENTED"); }
/** Store status + latest deposit payment. */
export async function getDepositStatus(storeId: string): Promise<DepositStatusView> { throw new Error("NOT_IMPLEMENTED"); }
/** Name/logo/color/welcome (subdomain fixed). */
export async function updateBranding(storeId: string, input: BrandingInput): Promise<StoreOwnerView> { throw new Error("NOT_IMPLEMENTED"); }
/** "Email me on every sale". */
export async function setNotifyEachSale(storeId: string, on: boolean): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }
/** All active products with base/min/max/profit. */
export async function getResellerPrices(storeId: string): Promise<ResellerPriceRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Bulk upsert; any row out of range → PRICE_OUT_OF_RANGE and nothing saved. */
export async function setResellerPrices(storeId: string, rows: { productId: string; price: string }[]): Promise<ResellerPriceRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin list. */
export async function listResellers(filter?: { status?: StoreStatusName; search?: string }): Promise<ResellerRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin Suspend/Activate (ACTIVE ↔ SUSPENDED only). */
export async function setStoreStatus(storeId: string, status: "ACTIVE" | "SUSPENDED"): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }

