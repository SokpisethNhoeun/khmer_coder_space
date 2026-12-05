/**
 * Helpers shared by the customer / admin / reseller tool lists (§8 Tools).
 * Everything here is scope-free: callers always pass ids taken from ToolCtx, never from the model.
 */
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import { AppError, getStoreById, isStoreOpen, type InputPresetName, type OrderView } from "@shop/core";
import type { ToolCtx } from "../types";

// ───────────────────────── zod pieces ─────────────────────────

/** Report range accepted by the sales tools. */
export const RangeInput = z.enum(["today", "7d", "30d"]).describe('Time range: "today", "7d" (last 7 days) or "30d" (last 30 days)');

/** List size for order lists (default 20, max 50). */
export const ListLimit = z.number().int().min(1).max(50).optional().describe("How many rows to return (1-50, default 20)");

export const DEFAULT_LIST_LIMIT = 20;

/** Money as a string with at most 2 decimals ("1.50"). */
export const MONEY_RE = /^\d{1,8}(\.\d{1,2})?$/;

// ───────────────────────── money ─────────────────────────

/** Parse a validated money value (string or number from the model) into a Decimal — never float math. */
export function toDecimal(v: string | number): Prisma.Decimal {
  const s = String(v).trim();
  if (!MONEY_RE.test(s)) throw new AppError("VALIDATION", "Enter an amount like 1.50");
  return new Prisma.Decimal(s);
}

/** Decimal or money string → "1.50". */
export function money(v: Prisma.Decimal | string): string {
  return new Prisma.Decimal(v).toFixed(2);
}

/** "$1.50". */
export function usd(v: Prisma.Decimal | string): string {
  return `$${money(v)}`;
}

// ───────────────────────── text ─────────────────────────

/** "jo***@gmail.com" — never return a full email. */
export function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const shown = local.slice(0, Math.min(2, local.length));
  return `${shown}***@${domain}`;
}

/** Trim a string to max chars (for compact tool results and summaries). */
export function clip(s: string | null | undefined, max: number): string {
  if (!s) return "";
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}

/** First zod issue message as an AppError VALIDATION. */
export function zodToAppError(e: unknown, fallback = "Invalid input"): AppError {
  if (e instanceof z.ZodError) return new AppError("VALIDATION", e.issues[0]?.message ?? fallback);
  return new AppError("VALIDATION", fallback);
}

// ───────────────────────── scope guards ─────────────────────────

export function requireCustomer(ctx: ToolCtx): string {
  if (ctx.actor.type !== "CUSTOMER" || ctx.actorType !== "CUSTOMER") throw new AppError("FORBIDDEN", "Not allowed", 403);
  return ctx.actorId;
}

export function requireAdmin(ctx: ToolCtx): void {
  if (ctx.actor.type !== "ADMIN" || ctx.actorType !== "ADMIN" || !ctx.isMainStore) throw new AppError("FORBIDDEN", "Not allowed", 403);
}

export function requireReseller(ctx: ToolCtx): string {
  if (ctx.actor.type !== "RESELLER" || ctx.actorType !== "RESELLER" || ctx.isMainStore) throw new AppError("FORBIDDEN", "Not allowed", 403);
  if (ctx.actor.storeId !== ctx.storeId) throw new AppError("FORBIDDEN", "Not allowed", 403);
  return ctx.storeId;
}

/** Reseller write tools need an ACTIVE store (same rule as requireWritableReseller). */
export async function requireWritableStore(storeId: string): Promise<void> {
  const store = await getStoreById(storeId);
  if (!isStoreOpen(store)) throw new AppError("STORE_UNAVAILABLE", "Your store is not active, so this change is not allowed right now.");
}

// ───────────────────────── products ─────────────────────────

export type ProductWithGame = {
  id: string;
  name: string;
  basePrice: Prisma.Decimal;
  active: boolean;
  game: { id: string; slug: string; name: string; active: boolean; inputPreset: InputPresetName };
};

/** Product + its game, or NOT_FOUND. */
export async function loadProduct(productId: string): Promise<ProductWithGame> {
  const p = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      basePrice: true,
      active: true,
      game: { select: { id: true, slug: true, name: true, active: true, inputPreset: true } },
    },
  });
  if (!p) throw new AppError("NOT_FOUND", "Product not found", 404);
  return p;
}

// ───────────────────────── compact rows ─────────────────────────

/** Customer-facing order row: never basePrice / profit / delivery code / ids of other stores. */
export function customerOrderRow(o: OrderView) {
  return {
    code: o.code,
    product: o.productName,
    game: o.gameSlug,
    player: o.playerDisplay,
    price: o.sellPrice,
    status: o.status,
    failReason: o.failReason,
    createdAt: o.createdAt,
    paidAt: o.paidAt,
    deliveredAt: o.deliveredAt,
  };
}

/** Staff order row (admin / owning reseller). No delivery codes, no emails (customerLabel is already masked). */
export function staffOrderRow(o: OrderView, withStore: boolean) {
  return {
    code: o.code,
    ...(withStore ? { store: o.storeSlug ?? null } : {}),
    product: o.productName,
    player: o.playerDisplay,
    customer: o.customerLabel ?? null,
    sellPrice: o.sellPrice,
    profit: o.profit ?? null,
    status: o.status,
    failReason: o.failReason,
    createdAt: o.createdAt,
  };
}
