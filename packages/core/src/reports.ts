import { z } from "zod";
import { Prisma, prisma } from "@shop/db";
import { AppError } from "./errors";
import { maskEmail, money, orderViewInclude, toMoney, toOrderView } from "./internal";
import { ORDER_STATUSES } from "./types";
import type { OrderStatusName, ReportRange, SalesDayRow, SalesSummary, SuspiciousGroup, TopProductRow } from "./types";
export type ReportScope = { storeId?: string };

// ───────────────────────── Private helpers ─────────────────────────
//
// Time windows are computed in UTC, consistently everywhere in this file:
//   "today" = from 00:00 UTC today, "7d" = from 00:00 UTC six days ago (7 calendar days incl. today),
//   "30d"   = from 00:00 UTC 29 days ago. salesByDay buckets use the same UTC calendar days ("YYYY-MM-DD"),
//   so salesSummary(scope, "7d") covers exactly the days of salesByDay(scope, 7).

const DAY_MS = 86_400_000;
const rangeSchema = z.enum(["today", "7d", "30d"]);
const RANGE_DAYS: Record<ReportRange, number> = { today: 1, "7d": 7, "30d": 30 };

/** 00:00:00.000 UTC of the given instant's day. */
function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Start of a window covering `days` UTC calendar days ending today (inclusive). */
function windowStart(days: number, now = new Date()): Date {
  return new Date(startOfUtcDay(now).getTime() - (days - 1) * DAY_MS);
}

function parseRange(range: unknown): ReportRange {
  const r = rangeSchema.safeParse(range);
  if (!r.success) throw new AppError("VALIDATION", "Invalid report range", 400);
  return r.data;
}

function rangeStart(range: unknown): Date {
  return windowStart(RANGE_DAYS[parseRange(range)]);
}

/** Integer clamp; non-finite input falls back to `fallback`. */
function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : fallback;
  return Math.min(max, Math.max(min, n));
}

/** Store filter: undefined = all stores (admin), else that store only. */
function scopeWhere(scope: ReportScope | undefined): Prisma.OrderWhereInput {
  const storeId = scope?.storeId;
  if (storeId === undefined) return {};
  if (typeof storeId !== "string" || storeId.length === 0) throw new AppError("VALIDATION", "Invalid store scope", 400);
  return { storeId };
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// ───────────────────────── Public API ─────────────────────────

/** orders/byStatus by createdAt; revenue/profit DELIVERED by deliveredAt (Decimal). */
export async function salesSummary(scope: ReportScope, range: ReportRange): Promise<SalesSummary> {
  const since = rangeStart(range);
  const base = scopeWhere(scope);

  const [statusGroups, delivered] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      where: { ...base, createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { ...base, status: "DELIVERED", deliveredAt: { gte: since } },
      _sum: { sellPrice: true, profit: true },
    }),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatusName, number>;
  let orders = 0;
  for (const g of statusGroups) {
    byStatus[g.status as OrderStatusName] = g._count._all;
    orders += g._count._all;
  }

  return {
    orders,
    revenue: toMoney(delivered._sum.sellPrice ?? money(0)),
    profit: toMoney(delivered._sum.profit ?? money(0)),
    byStatus,
  };
}

/** Top by delivered count (default 5, max 50). */
export async function topProducts(scope: ReportScope, range: ReportRange, limit?: number): Promise<TopProductRow[]> {
  const since = rangeStart(range);
  const take = clampInt(limit ?? 5, 1, 50, 5);

  const groups = await prisma.order.groupBy({
    by: ["productId", "productName"],
    where: { ...scopeWhere(scope), status: "DELIVERED", deliveredAt: { gte: since } },
    _count: { _all: true },
    _sum: { sellPrice: true },
  });

  // Merge snapshot-name variants of the same product (e.g. renamed mid-range); show the most common name.
  const byProduct = new Map<string, { name: string; nameCount: number; count: number; revenue: Prisma.Decimal }>();
  for (const g of groups) {
    const cnt = g._count._all;
    const rev = g._sum.sellPrice ?? money(0);
    const cur = byProduct.get(g.productId);
    if (!cur) {
      byProduct.set(g.productId, { name: g.productName, nameCount: cnt, count: cnt, revenue: money(rev) });
    } else {
      cur.count += cnt;
      cur.revenue = cur.revenue.plus(rev);
      if (cnt > cur.nameCount) {
        cur.name = g.productName;
        cur.nameCount = cnt;
      }
    }
  }

  return [...byProduct.values()]
    .sort((a, b) => b.count - a.count || b.revenue.comparedTo(a.revenue) || a.name.localeCompare(b.name))
    .slice(0, take)
    .map((p) => ({ productName: p.name, count: p.count, revenue: toMoney(p.revenue) }));
}

/** Last N days, zero-filled, oldest first. */
export async function salesByDay(scope: ReportScope, days: number): Promise<SalesDayRow[]> {
  const n = clampInt(days, 1, 90, 7);
  const now = new Date();
  const since = windowStart(n, now);

  const rows = await prisma.order.findMany({
    where: { ...scopeWhere(scope), status: "DELIVERED", deliveredAt: { gte: since } },
    select: { deliveredAt: true, sellPrice: true, profit: true },
  });

  const buckets = new Map<string, { orders: number; revenue: Prisma.Decimal; profit: Prisma.Decimal }>();
  for (let i = 0; i < n; i++) {
    buckets.set(dayKey(new Date(since.getTime() + i * DAY_MS)), { orders: 0, revenue: money(0), profit: money(0) });
  }
  for (const r of rows) {
    if (!r.deliveredAt) continue;
    const b = buckets.get(dayKey(r.deliveredAt));
    if (!b) continue; // delivered "in the future" relative to now (clock skew) — outside the window
    b.orders += 1;
    b.revenue = b.revenue.plus(r.sellPrice);
    b.profit = b.profit.plus(r.profit);
  }

  return [...buckets.entries()].map(([date, b]) => ({
    date,
    orders: b.orders,
    revenue: toMoney(b.revenue),
    profit: toMoney(b.profit),
  }));
}

/** ≥3 FAILED same playerId 24h; ≥5 unpaid same customer 1h. */
export async function findSuspiciousOrders(scope: ReportScope): Promise<SuspiciousGroup[]> {
  const base = scopeWhere(scope);
  const now = Date.now();
  const since24h = new Date(now - DAY_MS);
  const since1h = new Date(now - 3_600_000);
  const MAX_ORDERS_PER_GROUP = 50;

  const failedWhere: Prisma.OrderWhereInput = { ...base, status: "FAILED", playerId: { not: null }, createdAt: { gte: since24h } };
  const unpaidWhere: Prisma.OrderWhereInput = {
    ...base,
    status: { in: ["PENDING_PAYMENT", "EXPIRED"] },
    paidAt: null,
    createdAt: { gte: since1h },
  };

  const [failedGroups, unpaidGroups] = await Promise.all([
    prisma.order.groupBy({
      by: ["playerId"],
      where: failedWhere,
      _count: { _all: true },
      having: { playerId: { _count: { gte: 3 } } },
    }),
    prisma.order.groupBy({
      by: ["customerId"],
      where: unpaidWhere,
      _count: { _all: true },
      having: { customerId: { _count: { gte: 5 } } },
    }),
  ]);

  const result: SuspiciousGroup[] = [];

  for (const g of failedGroups) {
    if (!g.playerId) continue;
    const orders = await prisma.order.findMany({
      where: { ...failedWhere, playerId: g.playerId },
      include: orderViewInclude,
      orderBy: { createdAt: "desc" },
      take: MAX_ORDERS_PER_GROUP,
    });
    result.push({
      reason: `${g._count._all} failed orders for player ID ${g.playerId} in the last 24h`,
      orders: orders.map((o) => toOrderView(o, { staff: true })),
    });
  }

  for (const g of unpaidGroups) {
    const orders = await prisma.order.findMany({
      where: { ...unpaidWhere, customerId: g.customerId },
      include: orderViewInclude,
      orderBy: { createdAt: "desc" },
      take: MAX_ORDERS_PER_GROUP,
    });
    const c = orders[0]?.customer;
    const label = c?.email ? maskEmail(c.email) : (c?.name ?? "a customer");
    result.push({
      reason: `${g._count._all} unpaid orders by ${label} in the last hour`,
      orders: orders.map((o) => toOrderView(o, { staff: true })),
    });
  }

  return result;
}
