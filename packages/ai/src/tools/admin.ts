/**
 * Admin tools (§8 Tools). Scope: all stores (reads); ctx.storeId is the main store (broadcast).
 * No payment / wallet / withdrawal / refund / delivery actions — those stay in the admin UI.
 */
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import {
  AppError,
  Id,
  MoneyString,
  Name,
  ORDER_STATUSES,
  STORE_STATUSES,
  SlugInput,
  WITHDRAWAL_STATUSES,
  adminCreateProduct,
  adminUpdateProduct,
  enqueueBroadcast,
  findSuspiciousOrders,
  getStoreBySlug,
  listOrders,
  listResellers,
  listWithdrawals,
  salesSummary,
  setStoreStatus,
  topProducts,
  type StorePublic,
} from "@shop/core";
import type { AnyToolDef, ToolCtx } from "../types";
import { defineTool } from "./registry";
import { DEFAULT_LIST_LIMIT, ListLimit, RangeInput, clip, loadProduct, requireAdmin, staffOrderRow, toDecimal, usd } from "./shared";

const StoreSlugInput = z.string().trim().toLowerCase().min(1).max(20).describe('Store subdomain slug, e.g. "demo" ("main" = the main store)');
const MAX_ROWS = 50;
const PositivePrice = MoneyString.refine((s) => new Prisma.Decimal(s).gt(0), "Price must be greater than 0").describe('Price in USD, e.g. "1.65"');

async function storeBySlug(slug: string): Promise<StorePublic> {
  const store = await getStoreBySlug(slug);
  if (!store) throw new AppError("NOT_FOUND", `Store "${slug}" not found`, 404);
  return store;
}

// ───────────────────────── read tools ─────────────────────────

const salesSummaryTool = defineTool({
  name: "sales_summary",
  description:
    "Sales summary (orders, revenue, profit, orders by status) for today, 7d or 30d — all stores, or one store by slug. Call for questions about sales, revenue or profit.",
  input: z.object({ range: RangeInput, storeSlug: StoreSlugInput.optional() }).strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    const store = args.storeSlug ? await storeBySlug(args.storeSlug) : null;
    const s = await salesSummary(store ? { storeId: store.id } : {}, args.range);
    return { range: args.range, store: store ? store.slug : "all", orders: s.orders, revenue: s.revenue, profit: s.profit, byStatus: s.byStatus };
  },
});

const topProductsTool = defineTool({
  name: "top_products",
  description: "Best-selling packages across all stores (delivered count + revenue) for today, 7d or 30d. Call for 'what sells best' questions.",
  input: z.object({ range: RangeInput }).strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    const rows = await topProducts({}, args.range, 10);
    return { range: args.range, products: rows };
  },
});

const listOrdersTool = defineTool({
  name: "list_orders",
  description: "Recent orders across all stores (or one store), optionally filtered by status. Call when the admin asks to see orders, e.g. failed orders.",
  input: z
    .object({
      status: z.enum(ORDER_STATUSES).optional().describe("Order status filter"),
      storeSlug: StoreSlugInput.optional(),
      limit: ListLimit,
    })
    .strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    const store = args.storeSlug ? await storeBySlug(args.storeSlug) : null;
    const orders = await listOrders({ storeId: store?.id, status: args.status, limit: args.limit ?? DEFAULT_LIST_LIMIT });
    return { orders: orders.slice(0, MAX_ROWS).map((o) => staffOrderRow(o, true)) };
  },
});

const findSuspiciousTool = defineTool({
  name: "find_suspicious_orders",
  description:
    "Find suspicious order patterns across all stores (3+ failed orders for the same player ID in 24h, 5+ unpaid orders by one customer in 1h). Call when the admin asks about fraud or suspicious activity.",
  input: z.object({}).strict(),
  kind: "read",
  async run(_args, ctx) {
    requireAdmin(ctx);
    const groups = await findSuspiciousOrders({});
    return {
      groups: groups.slice(0, 10).map((g) => ({
        reason: g.reason,
        count: g.orders.length,
        orders: g.orders.slice(0, 10).map((o) => staffOrderRow(o, true)),
      })),
    };
  },
});

const listResellersTool = defineTool({
  name: "list_resellers",
  description: "List reseller stores (slug, name, status, balances, delivered orders, sales), optionally by store status. Call for questions about resellers.",
  input: z.object({ status: z.enum(STORE_STATUSES).optional().describe("Store status filter") }).strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    const rows = await listResellers({ status: args.status });
    return {
      resellers: rows.slice(0, MAX_ROWS).map((r) => ({
        slug: r.slug,
        storeName: r.storeName,
        owner: r.ownerName,
        status: r.status,
        depositBalance: r.depositBalance,
        earningsBalance: r.earningsBalance,
        deliveredOrders: r.deliveredOrders,
        salesTotal: r.salesTotal,
        createdAt: r.createdAt,
      })),
      total: rows.length,
    };
  },
});

const listWithdrawalsTool = defineTool({
  name: "list_withdrawals",
  description:
    "List reseller withdrawal requests (store, source, amount, method, status), optionally by status. Read-only: the admin pays or rejects them in the Withdrawals page.",
  input: z.object({ status: z.enum(WITHDRAWAL_STATUSES).optional().describe("Withdrawal status filter") }).strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    const rows = await listWithdrawals({ status: args.status });
    return {
      withdrawals: rows.slice(0, MAX_ROWS).map((w) => ({
        store: w.storeSlug,
        source: w.source,
        amount: w.amount,
        method: w.method,
        status: w.status,
        adminNote: w.adminNote,
        createdAt: w.createdAt,
        processedAt: w.processedAt,
      })),
      total: rows.length,
    };
  },
});

/** Lowercase letters/digits only, so "Free Fire", "free-fire" and "freefire" match. */
function norm(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

const listProductsTool = defineTool({
  name: "list_products",
  description:
    "All games and their packages in one compact list (including inactive ones). Each package line is \"name | $basePrice | id:<productId>\" " +
    "plus \" | inactive\" when hidden. Call it once with no filter for a full price list, or with `game` for one game. " +
    "Call before propose_base_price or propose_toggle_product to get the product id (never show ids to the user).",
  input: z
    .object({
      game: z.string().trim().min(1).max(40).optional().describe('Only this game: name, slug or alias, e.g. "mlbb", "ml" or "free fire"'),
      search: z.string().trim().min(1).max(40).optional().describe('Only packages whose name contains this text, e.g. "weekly"'),
    })
    .strict(),
  kind: "read",
  async run(args, ctx) {
    requireAdmin(ctx);
    // Only the fields the list needs (lighter than adminListGames, which loads every game column).
    const games = await prisma.game.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        slug: true,
        name: true,
        aliases: true,
        active: true,
        products: { orderBy: [{ sortOrder: "asc" }, { basePrice: "asc" }], select: { id: true, name: true, basePrice: true, active: true } },
      },
    });
    const wantGame = args.game ? norm(args.game) : "";
    const wantProduct = args.search ? norm(args.search) : "";
    const out: { game: string; inactive?: true; packages: string[] }[] = [];
    let total = 0;
    for (const g of games) {
      if (wantGame) {
        const keys = [g.slug, g.name, ...g.aliases].map(norm);
        if (!keys.some((k) => k === wantGame || k.includes(wantGame) || (k.length >= 2 && wantGame.includes(k)))) continue;
      }
      const products = wantProduct ? g.products.filter((p) => norm(p.name).includes(wantProduct)) : g.products;
      if (products.length === 0) continue;
      total += products.length;
      out.push({
        game: `${g.name} (${g.slug})`,
        ...(g.active ? {} : { inactive: true as const }),
        packages: products.map((p) => `${clip(p.name, 60)} | ${usd(p.basePrice)} | id:${p.id}${p.active ? "" : " | inactive"}`),
      });
    }
    if (out.length === 0) throw new AppError("NOT_FOUND", args.game ? `No game or package matches "${args.game}".` : "No matching products", 404);
    return { totalPackages: total, games: out };
  },
});

// ───────────────────────── write tools ─────────────────────────

const BasePriceArgs = z.object({ productId: Id.describe("Product id"), newPrice: PositivePrice }).strict();

const proposeBasePrice = defineTool({
  name: "propose_base_price",
  description: "Propose a new base (main store) price for one product. The admin must approve. Reseller prices follow the base price limits.",
  input: BasePriceArgs,
  kind: "write",
  async summarize(args, ctx) {
    requireAdmin(ctx);
    const p = await loadProduct(args.productId);
    const next = toDecimal(args.newPrice);
    if (next.eq(p.basePrice)) throw new AppError("INVALID_STATE", "The base price is already that value.");
    return `Change base price of ${p.game.name} ${p.name} from ${usd(p.basePrice)} to ${usd(next)}`;
  },
  async run(args, ctx) {
    requireAdmin(ctx);
    const p = await loadProduct(args.productId);
    const next = toDecimal(args.newPrice);
    const row = await adminUpdateProduct(p.id, { basePrice: next.toFixed(2) });
    return { message: `Base price of ${p.game.name} ${row.name} is now ${usd(row.basePrice)}.` };
  },
});

const NewProductArgs = z
  .object({
    gameSlug: SlugInput.describe('Game slug, e.g. "mlbb"'),
    name: Name.describe('Package name, e.g. "86 Diamonds"'),
    basePrice: PositivePrice,
  })
  .strict();
type NewProductArgs = z.infer<typeof NewProductArgs>;

async function checkNewProduct(args: NewProductArgs) {
  const game = await prisma.game.findUnique({ where: { slug: args.gameSlug }, select: { id: true, name: true } });
  if (!game) throw new AppError("NOT_FOUND", `Game "${args.gameSlug}" not found`, 404);
  const dup = await prisma.product.findFirst({
    where: { gameId: game.id, name: { equals: args.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (dup) throw new AppError("VALIDATION", `${game.name} already has a package named "${args.name}".`);
  return game;
}

const proposeNewProduct = defineTool({
  name: "propose_new_product",
  description: "Propose adding a new package (product) to an existing game with a base price. The admin must approve.",
  input: NewProductArgs,
  kind: "write",
  async summarize(args, ctx) {
    requireAdmin(ctx);
    const game = await checkNewProduct(args);
    return `Add package "${clip(args.name, 80)}" to ${game.name} at base price ${usd(toDecimal(args.basePrice))}`;
  },
  async run(args, ctx) {
    requireAdmin(ctx);
    const game = await checkNewProduct(args);
    const agg = await prisma.product.aggregate({ where: { gameId: game.id }, _max: { sortOrder: true } });
    const sortOrder = Math.min((agg._max.sortOrder ?? 0) + 1, 10000);
    const row = await adminCreateProduct({ gameId: game.id, name: args.name, basePrice: toDecimal(args.basePrice).toFixed(2), active: true, sortOrder });
    return { message: `Added ${game.name} ${row.name} at base price ${usd(row.basePrice)}.` };
  },
});

const ToggleArgs = z.object({ productId: Id.describe("Product id"), active: z.boolean().describe("true = sell it, false = hide it") }).strict();

const proposeToggleProduct = defineTool({
  name: "propose_toggle_product",
  description: "Propose activating or deactivating one product (deactivated packages are hidden in every store). The admin must approve.",
  input: ToggleArgs,
  kind: "write",
  async summarize(args, ctx) {
    requireAdmin(ctx);
    const p = await loadProduct(args.productId);
    if (p.active === args.active) throw new AppError("INVALID_STATE", `This package is already ${args.active ? "active" : "inactive"}.`);
    return `${args.active ? "Activate" : "Deactivate"} ${p.game.name} ${p.name}`;
  },
  async run(args, ctx) {
    requireAdmin(ctx);
    const p = await loadProduct(args.productId);
    const row = await adminUpdateProduct(p.id, { active: args.active });
    return { message: `${p.game.name} ${row.name} is now ${row.active ? "active" : "inactive"}.` };
  },
});

const StoreStatusArgs = z
  .object({ storeSlug: StoreSlugInput, status: z.enum(["ACTIVE", "SUSPENDED"]).describe("ACTIVE to re-open, SUSPENDED to suspend") })
  .strict();
type StoreStatusArgs = z.infer<typeof StoreStatusArgs>;

async function checkStoreStatus(args: StoreStatusArgs): Promise<StorePublic> {
  const store = await storeBySlug(args.storeSlug);
  if (store.isMain) throw new AppError("FORBIDDEN", "The main store's status cannot be changed.", 403);
  if (store.status !== "ACTIVE" && store.status !== "SUSPENDED") {
    throw new AppError("INVALID_STATE", `Store "${store.slug}" is ${store.status}; only ACTIVE and SUSPENDED stores can be switched.`);
  }
  if (store.status === args.status) throw new AppError("INVALID_STATE", `Store "${store.slug}" is already ${store.status}.`);
  return store;
}

const proposeStoreStatus = defineTool({
  name: "propose_store_status",
  description: "Propose suspending or re-activating one reseller store by slug (never the main store). The admin must approve.",
  input: StoreStatusArgs,
  kind: "write",
  async summarize(args, ctx) {
    requireAdmin(ctx);
    const store = await checkStoreStatus(args);
    return `${args.status === "SUSPENDED" ? "Suspend" : "Activate"} store "${store.name}" (${store.slug})`;
  },
  async run(args, ctx) {
    requireAdmin(ctx);
    const store = await checkStoreStatus(args);
    await setStoreStatus(store.id, args.status);
    return { message: `Store "${store.name}" is now ${args.status}.` };
  },
});

const BroadcastArgs = z
  .object({
    subject: z.string().trim().min(1).max(120).describe("Email subject (max 120 chars)"),
    text: z.string().trim().min(1).max(2000).describe("Plain-text email body (max 2000 chars)"),
  })
  .strict();

async function customerCount(ctx: ToolCtx): Promise<number> {
  const n = await prisma.customer.count({ where: { storeId: ctx.storeId, email: { not: null } } });
  return Math.min(n, 200);
}

const proposeBroadcast = defineTool({
  name: "propose_broadcast",
  description: "Propose an email broadcast to the main store's customers (max 200). The admin must approve before anything is sent.",
  input: BroadcastArgs,
  kind: "write",
  async summarize(args, ctx) {
    requireAdmin(ctx);
    const n = await customerCount(ctx);
    if (n === 0) throw new AppError("INVALID_STATE", "The main store has no customers with an email yet.");
    return `Email "${clip(args.subject, 120)}" to ${n} customer${n === 1 ? "" : "s"} of ${ctx.storeName}`;
  },
  async run(args, ctx) {
    requireAdmin(ctx);
    const n = await enqueueBroadcast(ctx.storeId, args.subject, args.text);
    return { message: `Broadcast queued for ${n} customer${n === 1 ? "" : "s"}.` };
  },
});

export const adminTools: AnyToolDef[] = [
  salesSummaryTool,
  topProductsTool,
  listOrdersTool,
  findSuspiciousTool,
  listResellersTool,
  listWithdrawalsTool,
  listProductsTool,
  proposeBasePrice,
  proposeNewProduct,
  proposeToggleProduct,
  proposeStoreStatus,
  proposeBroadcast,
];
