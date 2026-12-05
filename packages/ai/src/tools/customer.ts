/**
 * Customer tools (§8 Tools). Scope = ctx.storeId (this store's prices) + ctx.actorId (own orders only).
 * Customer-facing results never include basePrice / profit, emails, tokens or delivery codes.
 */
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import {
  AppError,
  GAME_CATEGORIES,
  Id,
  PRESETS,
  createOrder,
  getCatalog,
  getCatalogGame,
  findGameByText,
  getCustomer,
  getOrderForCustomer,
  getStoreById,
  getStorePrice,
  isStoreOpen,
  listCustomerOrders,
  notify,
  parsePlayerInput,
  type PlayerInput,
} from "@shop/core";
import type { AnyToolDef, ToolCtx } from "../types";
import { defineTool } from "./registry";
import { MONEY_RE, clip, customerOrderRow, loadProduct, maskEmail, money, requireCustomer, toDecimal, usd, zodToAppError } from "./shared";

const GameSlug = z.string().trim().toLowerCase().min(1).max(40).describe('Game slug, name or short alias, e.g. "mlbb", "ml", "free fire", "ff"');

/** Game by slug, else by name/alias ("ml", "free fire"), at this store's prices. */
async function resolveGame(storeId: string, slugOrName: string) {
  return (await getCatalogGame(storeId, slugOrName)) ?? (await findGameByText(storeId, slugOrName));
}
const MAX_GAMES = 20;
const MAX_PACKAGES = 30;

// ───────────────────────── read tools ─────────────────────────

const listGames = defineTool({
  name: "list_games",
  description:
    "List the games sold in this store (slug, name, category, starting price). Call when the customer asks what games are available or names a game you need the slug for.",
  input: z
    .object({
      category: z.enum(GAME_CATEGORIES).optional().describe("Filter: MOBILE, PC or VOUCHER"),
      search: z.string().trim().min(1).max(40).optional().describe("Game name or alias to search for"),
    })
    .strict(),
  kind: "read",
  async run(args, ctx) {
    requireCustomer(ctx);
    const games = await getCatalog(ctx.storeId, { category: args.category, search: args.search });
    return {
      games: games.slice(0, MAX_GAMES).map((g) => {
        let from: Prisma.Decimal | null = null;
        for (const p of g.packages) {
          const d = new Prisma.Decimal(p.price);
          if (from === null || d.lt(from)) from = d;
        }
        return {
          slug: g.slug,
          name: g.name,
          category: g.category,
          currency: g.currencyName,
          tagline: g.tagline,
          packages: g.packages.length,
          fromPrice: from ? money(from) : null,
        };
      }),
      total: games.length,
    };
  },
});

const listPackages = defineTool({
  name: "list_packages",
  description:
    "List the packages (id, name, price in USD) of one game at this store, plus the player fields the game needs. Call before recommending or ordering a package.",
  input: z.object({ gameSlug: GameSlug }).strict(),
  kind: "read",
  async run(args, ctx) {
    requireCustomer(ctx);
    const game = await resolveGame(ctx.storeId, args.gameSlug);
    if (!game) throw new AppError("NOT_FOUND", "Game not found in this store", 404);
    return {
      game: { slug: game.slug, name: game.name, currency: game.currencyName, needs: game.fields.map((f) => ({ key: f.key, label: f.label, options: f.options })) },
      packages: game.packages.slice(0, MAX_PACKAGES).map((p) => ({ id: p.id, name: p.name, price: p.price })),
    };
  },
});

const recommendPackages = defineTool({
  name: "recommend_packages",
  description:
    "Recommend the best packages of one game that fit the customer's budget in USD (largest first). Call when the customer says how much they want to spend.",
  input: z
    .object({
      gameSlug: GameSlug,
      budgetUsd: z
        .union([z.string().trim().regex(MONEY_RE, "Budget like 5 or 5.50"), z.number().min(0).max(99999999)])
        .describe('Budget in USD, e.g. "5" or "10.50"'),
    })
    .strict(),
  kind: "read",
  async run(args, ctx) {
    requireCustomer(ctx);
    const budget = toDecimal(args.budgetUsd);
    const game = await resolveGame(ctx.storeId, args.gameSlug);
    if (!game) throw new AppError("NOT_FOUND", "Game not found in this store", 404);
    const priced = game.packages.map((p) => ({ id: p.id, name: p.name, price: p.price, d: new Prisma.Decimal(p.price) }));
    const fits = priced.filter((p) => p.d.lte(budget)).sort((a, b) => b.d.comparedTo(a.d));
    const cheapest = [...priced].sort((a, b) => a.d.comparedTo(b.d))[0];
    return {
      game: { slug: game.slug, name: game.name },
      budget: money(budget),
      recommended: fits.slice(0, 3).map((p) => ({ id: p.id, name: p.name, price: p.price, change: money(budget.minus(p.d)) })),
      cheapest: fits.length === 0 && cheapest ? { id: cheapest.id, name: cheapest.name, price: cheapest.price } : null,
    };
  },
});

const myOrders = defineTool({
  name: "my_orders",
  description: "List the customer's own recent orders (code, product, price, status). Call when the customer asks about their orders.",
  input: z.object({ limit: z.number().int().min(1).max(20).optional().describe("How many orders (1-20, default 5)") }).strict(),
  kind: "read",
  async run(args, ctx) {
    const customerId = requireCustomer(ctx);
    const orders = await listCustomerOrders(customerId, args.limit ?? 5);
    return { orders: orders.map(customerOrderRow) };
  },
});

const orderStatus = defineTool({
  name: "order_status",
  description: 'Status of one of the customer\'s own orders by code like "ORD-AB12CD". Call when the customer gives an order code.',
  input: z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^ORD-[A-Z0-9]{6}$/i, "Order code looks like ORD-AB12CD")
        .transform((s) => s.toUpperCase())
        .describe("Order code, e.g. ORD-AB12CD"),
    })
    .strict(),
  kind: "read",
  async run(args, ctx) {
    const customerId = requireCustomer(ctx);
    const order = await getOrderForCustomer(customerId, args.code);
    if (order.storeId !== ctx.storeId) throw new AppError("NOT_FOUND", "Order not found", 404);
    return {
      order: customerOrderRow(order),
      payment: order.payment ? { status: order.payment.status, amount: order.payment.amount, expiresAt: order.payment.expiresAt } : null,
      hasVoucherCode: !!order.deliveryCode,
    };
  },
});

// ───────────────────────── write tool ─────────────────────────

const CreateOrderArgs = z
  .object({
    productId: Id.describe("Package id from list_packages"),
    playerId: z.string().trim().max(40).optional().describe("Player ID / UID / Riot ID (Name#TAG) / Player Tag (#2PP9QYL8V) as the game needs"),
    zoneId: z.string().trim().max(10).optional().describe("Zone ID (only for games that need it)"),
    server: z.string().trim().max(20).optional().describe("Server (only for games that need it): Asia, America, Europe, TW/HK/MO"),
  })
  .strict();
type CreateOrderArgs = z.infer<typeof CreateOrderArgs>;

type CheckedOrder = { gameName: string; productName: string; price: Prisma.Decimal; player: PlayerInput; playerDisplay: string };

/** Product active at THIS store, store open, player fields valid for the game's preset. Used by summarize AND run. */
async function checkOrder(args: CreateOrderArgs, ctx: ToolCtx): Promise<CheckedOrder> {
  requireCustomer(ctx);
  const store = await getStoreById(ctx.storeId);
  if (!isStoreOpen(store)) throw new AppError("STORE_UNAVAILABLE", "This store is not taking orders right now.");
  const product = await loadProduct(args.productId);
  if (!product.active || !product.game.active) throw new AppError("NOT_FOUND", "This package is not available", 404);
  const { price } = await getStorePrice(ctx.storeId, product.id);
  let player: PlayerInput;
  try {
    player = parsePlayerInput(product.game.inputPreset, { playerId: args.playerId, zoneId: args.zoneId, server: args.server });
  } catch (e) {
    throw zodToAppError(e, "Player details are missing or invalid");
  }
  return {
    gameName: product.game.name,
    productName: product.name,
    price,
    player,
    playerDisplay: PRESETS[product.game.inputPreset].format(player),
  };
}

const createOrderTool = defineTool({
  name: "create_order",
  description:
    "Propose buying one package for the customer. Needs the package id (from list_packages) and the player fields the game requires. The customer must approve; after approval a payment QR is shown. Never ask for or pass a price.",
  input: CreateOrderArgs,
  kind: "write",
  async summarize(args, ctx) {
    const c = await checkOrder(args, ctx);
    return `Buy ${c.gameName} ${c.productName} for ${c.playerDisplay} — ${usd(c.price)}`;
  },
  async run(args, ctx) {
    const c = await checkOrder(args, ctx);
    const { order, payment } = await createOrder(ctx.storeId, ctx.actorId, { productId: args.productId, ...c.player });
    return {
      message: `Order ${order.code} created: ${c.gameName} ${c.productName} for ${order.playerDisplay}. Scan the QR to pay ${usd(payment.amount)} before it expires.`,
      attachments: {
        qrDataUrl: payment.qrDataUrl,
        payUrl: payment.payUrl,
        orderCode: order.code,
        paymentId: payment.id,
        expiresAt: payment.expiresAt,
        amount: payment.amount,
      },
    };
  },
});

// ───────────────────────── notify tool ─────────────────────────

const requestHumanHelp = defineTool({
  name: "request_human_help",
  description:
    "Send the customer's problem to a human from the shop team by email. Call when the customer asks for a human, or when you cannot solve their problem. Include a short description of the issue.",
  input: z.object({ message: z.string().trim().min(1).max(500).describe("Short description of the problem (max 500 chars)") }).strict(),
  kind: "notify",
  async run(args, ctx) {
    const customerId = requireCustomer(ctx);
    const customer = await getCustomer(ctx.storeId, customerId);
    if (!customer) throw new AppError("NOT_FOUND", "Customer not found", 404);
    const recent = await prisma.notification.count({
      where: { type: "HELP_REQUEST", storeId: ctx.storeId, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
    }).catch(() => 0);
    if (recent >= 20) throw new AppError("RATE_LIMITED", "Our team already has many requests. Please try again in a few minutes.", 429);
    const customerLabel = customer.name?.trim() || maskEmail(customer.email) || "Customer";
    await notify({
      target: ctx.isMainStore ? "ADMIN" : "STORE_OWNER",
      type: "HELP_REQUEST",
      storeId: ctx.storeId,
      customerId,
      data: { customerLabel: clip(customerLabel, 80), storeSlug: ctx.storeSlug, message: args.message },
    });
    return { ok: true, message: "Your message was sent to our team. They will contact you by email." };
  },
});

export const customerTools: AnyToolDef[] = [
  listGames,
  listPackages,
  recommendPackages,
  myOrders,
  orderStatus,
  createOrderTool,
  requestHumanHelp,
];
