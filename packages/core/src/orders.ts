import { randomInt } from "node:crypto";
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import { newOrderCode, randomToken } from "./crypto";
import { saveGameIds } from "./customers";
import { getEnv } from "./env";
import { AppError } from "./errors";
import { addMinutes, addSeconds, applyMarkup, isUniqueViolation, money, orderViewInclude, roundMoney, toMoney, toOrderView, toPaymentView } from "./internal";
import { notify } from "./notifications";
import { PRESETS, parsePlayerInput } from "./presets";
import type { PlayerInput } from "./presets";
import { storeBaseUrl } from "./tenant";
import { CreateOrderInput as CreateOrderInputSchema, Id, ORDER_STATUSES } from "./types";
import type { CreateOrderInput, InputPresetName, OrderStatusName, OrderView, PaymentView } from "./types";

// ───────────────────────── Internal helpers ─────────────────────────

const PAYMENT_TTL_MINUTES = 10;
const DEMO_DELIVERY_DELAY_SECONDS = 5;
const DEMO_BATCH_SIZE = 20;
const CREATE_ORDER_ATTEMPTS = 3;
const VOUCHER_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const OrderCode = z.string().trim().toUpperCase().min(1).max(32);
const FailReason = z.string().trim().min(1, "Reason is required").max(200, "Reason is too long");
const ListOrdersFilter = z.object({
  storeId: Id.optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  limit: z.number().optional(),
});

function notFound(): AppError {
  return new AppError("NOT_FOUND", "Order not found", 404);
}

function parseOrderId(orderId: string): string {
  const r = Id.safeParse(orderId);
  if (!r.success) throw notFound();
  return r.data;
}

/** Integer limit clamped to [1, max]; anything invalid → default. */
function clampLimit(limit: number | undefined, def: number, max: number): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) return def;
  return Math.min(max, Math.max(1, Math.trunc(limit)));
}

/** Demo voucher code "DEMO-XXXX-XXXX-XXXX" (crypto-random A-Z0-9). */
function fakeVoucherCode(): string {
  const group = () => {
    let s = "";
    for (let i = 0; i < 4; i++) s += VOUCHER_ALPHABET[randomInt(VOUCHER_ALPHABET.length)];
    return s;
  };
  return `DEMO-${group()}-${group()}-${group()}`;
}

function publicOrigin(): string {
  return new URL(getEnv().PUBLIC_WEB_URL).origin;
}

/** Validate player fields with the game's preset → AppError VALIDATION on failure. */
function validatePlayer(preset: InputPresetName, input: PlayerInput): PlayerInput {
  try {
    return parsePlayerInput(preset, input);
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new AppError("VALIDATION", e.issues[0]?.message ?? "Invalid player details", 400);
    }
    throw e;
  }
}

/** Store selling price snapshot (§4.1): main = base; reseller = own price, else base + default markup. */
async function resolveSellPrice(
  store: { id: string; isMain: boolean },
  product: { id: string; basePrice: Prisma.Decimal },
): Promise<Prisma.Decimal> {
  const base = roundMoney(product.basePrice);
  if (store.isMain) return base;
  const own = await prisma.storeProductPrice.findUnique({
    where: { storeId_productId: { storeId: store.id, productId: product.id } },
    select: { price: true },
  });
  // Never sell below base (§4.1 min): a later basePrice increase must not create a negative-profit order.
  if (own) return Prisma.Decimal.max(roundMoney(own.price), base);
  const settings = await prisma.settings.findUnique({ where: { id: 1 }, select: { defaultMarkupPercent: true } });
  return applyMarkup(base, settings?.defaultMarkupPercent ?? 10);
}

// ───────────────────────── Customer-facing ─────────────────────────

/** ACTIVE store; preset validation; Order(PENDING_PAYMENT) + Payment(ORDER, +10 min); snapshot prices; profit 0 on main; saves ids. */
export async function createOrder(storeId: string, customerId: string, input: CreateOrderInput): Promise<{ order: OrderView; payment: PaymentView }> {
  const sid = Id.safeParse(storeId);
  const cid = Id.safeParse(customerId);
  if (!sid.success) throw new AppError("STORE_UNAVAILABLE", "Store unavailable", 403);
  if (!cid.success) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const parsed = CreateOrderInputSchema.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid order", 400);
  const body = parsed.data;

  const store = await prisma.store.findUnique({ where: { id: sid.data }, select: { id: true, isMain: true, status: true } });
  if (!store || store.status !== "ACTIVE") throw new AppError("STORE_UNAVAILABLE", "Store unavailable", 403);

  const customer = await prisma.customer.findUnique({ where: { id: cid.data }, select: { id: true, storeId: true } });
  if (!customer || customer.storeId !== store.id) throw new AppError("UNAUTHORIZED", "Please log in", 401);

  const product = await prisma.product.findUnique({
    where: { id: body.productId },
    include: { game: { select: { slug: true, name: true, active: true, inputPreset: true } } },
  });
  if (!product || !product.active || !product.game.active) throw new AppError("NOT_FOUND", "Product not found", 404);

  const preset = product.game.inputPreset as InputPresetName;
  const player: PlayerInput =
    preset === "NONE" ? {} : validatePlayer(preset, { playerId: body.playerId, zoneId: body.zoneId, server: body.server });

  const basePrice = roundMoney(product.basePrice);
  const sellPrice = await resolveSellPrice(store, product);
  const profit = store.isMain ? money(0) : sellPrice.sub(basePrice);
  const productName = `${product.game.name} · ${product.name}`;

  let created: { orderId: string; paymentId: string } | null = null;
  for (let attempt = 1; attempt <= CREATE_ORDER_ATTEMPTS && !created; attempt++) {
    try {
      created = await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
          data: {
            code: newOrderCode(),
            storeId: store.id,
            customerId: customer.id,
            productId: product.id,
            productName,
            playerId: player.playerId ?? null,
            zoneId: player.zoneId ?? null,
            server: player.server ?? null,
            sellPrice,
            basePrice,
            profit,
            status: "PENDING_PAYMENT",
          },
          select: { id: true },
        });
        const payment = await tx.payment.create({
          data: {
            token: randomToken(),
            purpose: "ORDER",
            amount: sellPrice,
            status: "PENDING",
            storeId: store.id,
            orderId: order.id,
            expiresAt: addMinutes(new Date(), PAYMENT_TTL_MINUTES),
          },
          select: { id: true },
        });
        return { orderId: order.id, paymentId: payment.id };
      });
    } catch (e) {
      // Order code / token collision: the whole tx was rolled back — retry with fresh random values.
      if (isUniqueViolation(e) && attempt < CREATE_ORDER_ATTEMPTS) continue;
      throw e;
    }
  }
  if (!created) throw new AppError("INVALID_STATE", "Could not create the order, please try again", 409);

  if (preset !== "NONE") {
    try {
      await saveGameIds(customer.id, product.game.slug, player);
    } catch (e) {
      // Saving ids is a convenience; the order itself is already committed.
      console.error(`[orders] saveGameIds failed: ${e instanceof Error ? e.name : "error"}`);
    }
  }

  const [order, payment] = await Promise.all([
    prisma.order.findUniqueOrThrow({ where: { id: created.orderId }, include: orderViewInclude }),
    prisma.payment.findUniqueOrThrow({ where: { id: created.paymentId } }),
  ]);
  return { order: toOrderView(order), payment: await toPaymentView(payment) };
}

/** Own order by code (customer view) + payment. */
export async function getOrderForCustomer(customerId: string, code: string): Promise<OrderView & { payment: PaymentView | null }> {
  const cid = Id.safeParse(customerId);
  const oc = OrderCode.safeParse(code);
  if (!cid.success || !oc.success) throw notFound();
  const order = await prisma.order.findFirst({
    where: { code: oc.data, customerId: cid.data },
    include: orderViewInclude,
  });
  if (!order) throw notFound();
  const payment = await prisma.payment.findUnique({ where: { orderId: order.id } });
  return { ...toOrderView(order), payment: payment ? await toPaymentView(payment) : null };
}

/** Own recent orders (default 20). */
export async function listCustomerOrders(customerId: string, limit?: number): Promise<OrderView[]> {
  const cid = Id.safeParse(customerId);
  if (!cid.success) return [];
  const orders = await prisma.order.findMany({
    where: { customerId: cid.data },
    include: orderViewInclude,
    orderBy: { createdAt: "desc" },
    take: clampLimit(limit, 20, 100),
  });
  return orders.map((o) => toOrderView(o));
}

/** Staff list (staff fields). */
export async function listOrders(filter: { storeId?: string; status?: OrderStatusName; limit?: number }): Promise<OrderView[]> {
  const r = ListOrdersFilter.safeParse(filter ?? {});
  if (!r.success) throw new AppError("VALIDATION", r.error.issues[0]?.message ?? "Invalid filter", 400);
  const where: Prisma.OrderWhereInput = {};
  if (r.data.storeId) where.storeId = r.data.storeId;
  if (r.data.status) where.status = r.data.status;
  const orders = await prisma.order.findMany({
    where,
    include: orderViewInclude,
    orderBy: { createdAt: "desc" },
    take: clampLimit(r.data.limit, 50, 200),
  });
  return orders.map((o) => toOrderView(o, { staff: true }));
}

// ───────────────────────── Fulfilment ─────────────────────────

/** PAID/PROCESSING → DELIVERED; PROFIT once; emails. */
export async function markDelivered(orderId: string): Promise<void> {
  const id = parseOrderId(orderId);
  const env = getEnv();

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: {
        product: { select: { game: { select: { inputPreset: true } } } },
        store: { select: { id: true, slug: true, isMain: true, notifyEachSale: true } },
      },
    });
    if (!order) throw notFound();

    const preset = order.product.game.inputPreset as InputPresetName;
    const deliveryCode = preset === "NONE" ? (order.deliveryCode ?? fakeVoucherCode()) : order.deliveryCode;

    // Conditional claim: the ONLY guarantee that delivery (and the profit credit) happens once.
    const claim = await tx.order.updateMany({
      where: { id, status: { in: ["PAID", "PROCESSING"] } },
      data: { status: "DELIVERED", deliveredAt: new Date(), deliveryCode },
    });
    if (claim.count !== 1) throw new AppError("INVALID_STATE", "Order is not awaiting delivery", 409);

    const profit = money(order.profit);
    let earningsBalance: Prisma.Decimal | null = null;
    if (!order.store.isMain && profit.gt(0)) {
      const wallet = await tx.wallet.update({
        where: { storeId: order.storeId },
        data: { earningsBalance: { increment: profit } },
        select: { id: true, earningsBalance: true },
      });
      await tx.ledgerEntry.create({
        data: { walletId: wallet.id, type: "PROFIT", account: "EARNINGS", amount: profit, refId: order.id, note: `Order ${order.code}` },
      });
      earningsBalance = wallet.earningsBalance;
    }

    await notify(
      {
        target: "CUSTOMER",
        type: "ORDER_DELIVERED",
        storeId: order.storeId,
        customerId: order.customerId,
        data: {
          orderCode: order.code,
          productName: order.productName,
          playerDisplay: PRESETS[preset].format({
            playerId: order.playerId ?? undefined,
            zoneId: order.zoneId ?? undefined,
            server: order.server ?? undefined,
          }),
          deliveryCode: deliveryCode ?? "",
          ordersUrl: `${storeBaseUrl(order.store.slug, env.PUBLIC_WEB_URL)}/orders`,
        },
      },
      tx,
    );

    if (!order.store.isMain && order.store.notifyEachSale) {
      const balance =
        earningsBalance ??
        (await tx.wallet.findUnique({ where: { storeId: order.storeId }, select: { earningsBalance: true } }))?.earningsBalance ??
        money(0);
      await notify(
        {
          target: "STORE_OWNER",
          type: "NEW_SALE",
          storeId: order.storeId,
          data: { orderCode: order.code, profit: toMoney(profit), earningsBalance: toMoney(balance) },
        },
        tx,
      );
    }
  });
}

/** → FAILED + reason; emails; no profit. */
export async function markFailed(orderId: string, reason: string): Promise<void> {
  const id = parseOrderId(orderId);
  const r = FailReason.safeParse(reason);
  if (!r.success) throw new AppError("VALIDATION", r.error.issues[0]?.message ?? "Invalid reason", 400);
  const failReason = r.data;

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { store: { select: { slug: true } } },
    });
    if (!order) throw notFound();

    const claim = await tx.order.updateMany({
      where: { id, status: { in: ["PAID", "PROCESSING"] } },
      data: { status: "FAILED", failReason },
    });
    if (claim.count !== 1) throw new AppError("INVALID_STATE", "Order cannot be failed in its current state", 409);

    await notify(
      {
        target: "ADMIN",
        type: "ORDER_FAILED_ADMIN",
        data: {
          orderCode: order.code,
          productName: order.productName,
          amount: toMoney(order.sellPrice),
          storeSlug: order.store.slug,
          reason: failReason,
          adminUrl: `${publicOrigin()}/admin/orders`,
        },
      },
      tx,
    );
    await notify(
      {
        target: "CUSTOMER",
        type: "ORDER_FAILED",
        storeId: order.storeId,
        customerId: order.customerId,
        data: { orderCode: order.code, productName: order.productName, reason: failReason },
      },
      tx,
    );
  });
}

/** FAILED → REFUNDED. */
export async function markRefunded(orderId: string): Promise<void> {
  const id = parseOrderId(orderId);
  const claim = await prisma.order.updateMany({ where: { id, status: "FAILED" }, data: { status: "REFUNDED" } });
  if (claim.count === 1) return;
  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound();
  throw new AppError("INVALID_STATE", "Only failed orders can be refunded", 409);
}

// ───────────────────────── Workers ─────────────────────────

/** Worker: demo deliveries; returns count. */
export async function processDemoDeliveries(): Promise<number> {
  if (!getEnv().DEMO_AUTO_DELIVER) return 0;
  const cutoff = addSeconds(new Date(), -DEMO_DELIVERY_DELAY_SECONDS);
  const due = await prisma.order.findMany({
    where: { status: "PAID", paidAt: { lt: cutoff } },
    select: { id: true, code: true, playerId: true },
    orderBy: { paidAt: "asc" },
    take: DEMO_BATCH_SIZE,
  });

  let processed = 0;
  for (const o of due) {
    try {
      const claim = await prisma.order.updateMany({ where: { id: o.id, status: "PAID" }, data: { status: "PROCESSING" } });
      if (claim.count !== 1) continue;
      if (o.playerId === "00000") await markFailed(o.id, "Invalid player ID");
      else await markDelivered(o.id);
      processed++;
    } catch (e) {
      const code = e instanceof AppError ? e.code : e instanceof Error ? e.name : "error";
      console.error(`[orders] demo delivery failed for ${o.code}: ${code}`);
    }
  }
  return processed;
}

/** Worker: expire stale payments/orders; returns count. */
export async function expireStale(): Promise<number> {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const payments = await tx.payment.updateMany({
      where: { status: "PENDING", expiresAt: { lt: now } },
      data: { status: "EXPIRED" },
    });
    const orders = await tx.order.updateMany({
      where: { status: "PENDING_PAYMENT", payment: { is: { status: "EXPIRED" } } },
      data: { status: "EXPIRED" },
    });
    return payments.count + orders.count;
  });
}
