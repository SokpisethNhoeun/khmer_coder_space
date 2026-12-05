/**
 * Reseller tools (§8 Tools). Scope: ctx.storeId ONLY (the reseller's own store) — never another store.
 * No wallet movement / withdrawal tools: wallet_summary is read-only.
 */
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import {
  AppError,
  BrandingInput,
  Id,
  MoneyString,
  ORDER_STATUSES,
  enqueueBroadcast,
  getResellerPrices,
  getSettings,
  getWallet,
  listOrders,
  salesSummary,
  setResellerPrices,
  topProducts,
  updateBranding,
  type ResellerPriceRow,
} from "@shop/core";
import type { AnyToolDef } from "../types";
import { defineTool } from "./registry";
import { DEFAULT_LIST_LIMIT, ListLimit, RangeInput, clip, requireReseller, requireWritableStore, staffOrderRow, toDecimal, usd } from "./shared";

const MAX_PRICE_ROWS = 100;

// ───────────────────────── read tools ─────────────────────────

const salesSummaryTool = defineTool({
  name: "sales_summary",
  description: "Your store's sales summary (orders, revenue, profit, orders by status) for today, 7d or 30d. Call for questions about sales or profit.",
  input: z.object({ range: RangeInput }).strict(),
  kind: "read",
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    const s = await salesSummary({ storeId }, args.range);
    return { range: args.range, orders: s.orders, revenue: s.revenue, profit: s.profit, byStatus: s.byStatus };
  },
});

const topProductsTool = defineTool({
  name: "top_products",
  description: "Your store's best-selling packages (delivered count + revenue) for today, 7d or 30d.",
  input: z.object({ range: RangeInput }).strict(),
  kind: "read",
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    const rows = await topProducts({ storeId }, args.range, 10);
    return { range: args.range, products: rows };
  },
});

const listOrdersTool = defineTool({
  name: "list_orders",
  description: "Recent orders of your store, optionally filtered by status. Call when the reseller asks to see orders.",
  input: z.object({ status: z.enum(ORDER_STATUSES).optional().describe("Order status filter"), limit: ListLimit }).strict(),
  kind: "read",
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    const orders = await listOrders({ storeId, status: args.status, limit: args.limit ?? DEFAULT_LIST_LIMIT });
    return { orders: orders.filter((o) => o.storeId === storeId).slice(0, 50).map((o) => staffOrderRow(o, false)) };
  },
});

const walletSummary = defineTool({
  name: "wallet_summary",
  description:
    "Your wallet: deposit balance, earnings balance and the last 10 ledger entries. Read-only — withdrawals are made in the Wallet page of the dashboard.",
  input: z.object({}).strict(),
  kind: "read",
  async run(_args, ctx) {
    const storeId = requireReseller(ctx);
    const [w, settings] = await Promise.all([getWallet(storeId), getSettings()]);
    return {
      depositBalance: w.depositBalance,
      earningsBalance: w.earningsBalance,
      minWithdrawal: settings.minWithdrawal,
      ledger: w.ledger.slice(0, 10).map((l) => ({ type: l.type, account: l.account, amount: l.amount, note: clip(l.note, 100) || null, createdAt: l.createdAt })),
    };
  },
});

const listMyPrices = defineTool({
  name: "list_my_prices",
  description:
    "Your selling prices per package with base price, allowed min/max and profit. Call before proposing a price change, to get the product id and the allowed range.",
  input: z.object({}).strict(),
  kind: "read",
  async run(_args, ctx) {
    const storeId = requireReseller(ctx);
    const rows = await getResellerPrices(storeId);
    return {
      prices: rows.slice(0, MAX_PRICE_ROWS).map((r) => ({
        productId: r.productId,
        game: r.gameName,
        product: r.productName,
        basePrice: r.basePrice,
        price: r.price,
        minPrice: r.minPrice,
        maxPrice: r.maxPrice,
        profit: r.profit,
        isCustom: r.isCustom,
      })),
      total: rows.length,
    };
  },
});

// ───────────────────────── write tools ─────────────────────────

const PriceArgs = z.object({ productId: Id.describe("Product id from list_my_prices"), price: MoneyString.describe('New selling price in USD, e.g. "1.75"') }).strict();
type PriceArgs = z.infer<typeof PriceArgs>;

/** Row of THIS store + range check (basePrice ≤ price ≤ max). Used by summarize AND run. */
async function checkPrice(storeId: string, args: PriceArgs): Promise<{ row: ResellerPriceRow; next: Prisma.Decimal }> {
  await requireWritableStore(storeId);
  const rows = await getResellerPrices(storeId);
  const row = rows.find((r) => r.productId === args.productId);
  if (!row) throw new AppError("NOT_FOUND", "Product not found in your price list", 404);
  const next = toDecimal(args.price);
  if (next.lt(new Prisma.Decimal(row.minPrice)) || next.gt(new Prisma.Decimal(row.maxPrice))) {
    throw new AppError("PRICE_OUT_OF_RANGE", `Price for ${row.gameName} ${row.productName} must be between ${usd(row.minPrice)} and ${usd(row.maxPrice)}.`);
  }
  return { row, next };
}

const proposePrice = defineTool({
  name: "propose_price",
  description: "Propose a new selling price for one package in your store (must be within the min/max from list_my_prices). The reseller must approve.",
  input: PriceArgs,
  kind: "write",
  async summarize(args, ctx) {
    const storeId = requireReseller(ctx);
    const { row, next } = await checkPrice(storeId, args);
    const profit = next.minus(new Prisma.Decimal(row.basePrice));
    return `Set ${row.gameName} ${row.productName} price from ${usd(row.price)} to ${usd(next)} (profit ${usd(profit)})`;
  },
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    const { row, next } = await checkPrice(storeId, args);
    const saved = await setResellerPrices(storeId, [{ productId: row.productId, price: next.toFixed(2) }]);
    const updated = saved.find((r) => r.productId === row.productId);
    return { message: `${row.gameName} ${row.productName} now sells for ${usd(updated ? updated.price : next)}.` };
  },
});

const BrandingArgs = BrandingInput.strict().refine(
  (v) => v.name !== undefined || v.logoUrl !== undefined || v.primaryColor !== undefined || v.welcomeText !== undefined,
  "Change at least one of: name, logoUrl, primaryColor, welcomeText",
);

const proposeBranding = defineTool({
  name: "propose_branding",
  description:
    'Propose branding changes for your store: name, logoUrl (http(s) URL, "" removes it), primaryColor (hex like #2563eb), welcomeText (max 300 chars). Send only the fields to change. The reseller must approve.',
  input: BrandingArgs,
  kind: "write",
  async summarize(args, ctx) {
    const storeId = requireReseller(ctx);
    await requireWritableStore(storeId);
    const parts: string[] = [];
    if (args.name !== undefined) parts.push(`name "${clip(args.name, 80)}"`);
    if (args.logoUrl !== undefined) parts.push(args.logoUrl === "" ? "remove logo" : `logo ${clip(args.logoUrl, 120)}`);
    if (args.primaryColor !== undefined) parts.push(`color ${args.primaryColor}`);
    if (args.welcomeText !== undefined) parts.push(`welcome text "${clip(args.welcomeText, 100)}"`);
    return `Update store branding: ${parts.join(", ")}`;
  },
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    await requireWritableStore(storeId);
    const store = await updateBranding(storeId, args);
    return { message: `Branding of ${store.name} updated.` };
  },
});

const BroadcastArgs = z
  .object({
    subject: z.string().trim().min(1).max(120).describe("Email subject (max 120 chars)"),
    text: z.string().trim().min(1).max(2000).describe("Plain-text email body (max 2000 chars)"),
  })
  .strict();

const proposeBroadcast = defineTool({
  name: "propose_broadcast",
  description: "Propose an email broadcast to your store's customers (max 200). The reseller must approve before anything is sent.",
  input: BroadcastArgs,
  kind: "write",
  async summarize(args, ctx) {
    const storeId = requireReseller(ctx);
    await requireWritableStore(storeId);
    const n = Math.min(await prisma.customer.count({ where: { storeId, email: { not: null } } }), 200);
    if (n === 0) throw new AppError("INVALID_STATE", "Your store has no customers with an email yet.");
    return `Email "${clip(args.subject, 120)}" to ${n} customer${n === 1 ? "" : "s"} of ${ctx.storeName}`;
  },
  async run(args, ctx) {
    const storeId = requireReseller(ctx);
    await requireWritableStore(storeId);
    const n = await enqueueBroadcast(storeId, args.subject, args.text);
    return { message: `Broadcast queued for ${n} customer${n === 1 ? "" : "s"}.` };
  },
});

export const resellerTools: AnyToolDef[] = [
  salesSummaryTool,
  topProductsTool,
  listOrdersTool,
  walletSummary,
  listMyPrices,
  proposePrice,
  proposeBranding,
  proposeBroadcast,
];
