import type { ReportRange, SalesDayRow, SalesSummary, SuspiciousGroup, TopProductRow } from "./types";
export type ReportScope = { storeId?: string };
/** orders/byStatus by createdAt; revenue/profit DELIVERED by deliveredAt (Decimal). */
export async function salesSummary(scope: ReportScope, range: ReportRange): Promise<SalesSummary> { throw new Error("NOT_IMPLEMENTED"); }
/** Top by delivered count (default 5, max 50). */
export async function topProducts(scope: ReportScope, range: ReportRange, limit?: number): Promise<TopProductRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Last N days, zero-filled, oldest first. */
export async function salesByDay(scope: ReportScope, days: number): Promise<SalesDayRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** ≥3 FAILED same playerId 24h; ≥5 unpaid same customer 1h. */
export async function findSuspiciousOrders(scope: ReportScope): Promise<SuspiciousGroup[]> { throw new Error("NOT_IMPLEMENTED"); }

