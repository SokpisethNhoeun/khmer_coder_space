import { z } from "zod";
import { prisma } from "@shop/db";
import { getEnv } from "./env";
import { AppError } from "./errors";
import { iso, money, toMoney } from "./internal";
import { notify } from "./notifications";
import { storeBaseUrl } from "./tenant";
import { Id } from "./types";
import type { OrderStatusName, PaymentPurposeName, PaymentStatusName, PayPageView } from "./types";

// ───────────────────────── Internal helpers ─────────────────────────

const Token = z.string().trim().regex(/^[A-Za-z0-9_-]{16,128}$/);
const DEFAULT_MERCHANT_NAME = "TopUp KH Co., Ltd";

function notFound(): AppError {
  return new AppError("NOT_FOUND", "Payment not found", 404);
}

function expired(): AppError {
  return new AppError("PAYMENT_EXPIRED", "This payment has expired", 410);
}

function parseToken(token: string): string {
  const r = Token.safeParse(token);
  if (!r.success) throw notFound();
  return r.data;
}

/** Read-only: a PENDING payment past its expiry is reported as EXPIRED (the worker writes it later). */
function effectiveStatus(p: { status: string; expiresAt: Date }, now: Date): PaymentStatusName {
  if (p.status === "PENDING" && p.expiresAt.getTime() <= now.getTime()) return "EXPIRED";
  return p.status as PaymentStatusName;
}

async function merchantName(): Promise<string> {
  const s = await prisma.settings.findUnique({ where: { id: 1 }, select: { merchantName: true } });
  return s?.merchantName ?? DEFAULT_MERCHANT_NAME;
}

async function loadPayPageView(where: { token: string } | { id: string }): Promise<PayPageView> {
  const p = await prisma.payment.findUnique({
    where,
    include: { order: { select: { code: true } } },
  });
  if (!p) throw notFound();
  return {
    merchantName: await merchantName(),
    amount: toMoney(p.amount),
    currency: p.currency,
    purpose: p.purpose as PaymentPurposeName,
    orderCode: p.order?.code ?? null,
    status: effectiveStatus(p, new Date()),
    expiresAt: iso(p.expiresAt),
  };
}

// ───────────────────────── Public API ─────────────────────────

/** Polling; every given scope field must match (customerId owns the order / storeId owns the payment). */
export async function getPaymentStatus(paymentId: string, scope: { customerId?: string; storeId?: string }): Promise<{ status: PaymentStatusName; orderStatus?: OrderStatusName }> {
  const idR = Id.safeParse(paymentId);
  if (!idR.success) throw notFound();
  const hasCustomer = typeof scope?.customerId === "string" && scope.customerId.length > 0;
  const hasStore = typeof scope?.storeId === "string" && scope.storeId.length > 0;
  if (!hasCustomer && !hasStore) throw notFound();

  const p = await prisma.payment.findUnique({
    where: { id: idR.data },
    select: { status: true, expiresAt: true, storeId: true, order: { select: { customerId: true, storeId: true, status: true } } },
  });
  if (!p) throw notFound();
  if (hasCustomer && p.order?.customerId !== scope.customerId) throw notFound();
  if (hasStore && p.storeId !== scope.storeId) throw notFound();

  const status = effectiveStatus(p, new Date());
  if (!p.order) return { status };
  const orderStatus =
    status === "EXPIRED" && p.order.status === "PENDING_PAYMENT" ? "EXPIRED" : (p.order.status as OrderStatusName);
  return { status, orderStatus };
}

/** Pay page data (merchantName from Settings). NOT_FOUND. */
export async function getPaymentByToken(token: string): Promise<PayPageView> {
  return loadPayPageView({ token: parseToken(token) });
}

/** Idempotent conditional confirm (see §4.2 step 7, §4.4 step 4). PAYMENT_EXPIRED. */
export async function confirmDemoPayment(token: string): Promise<PayPageView> {
  const t = parseToken(token);
  const env = getEnv();

  const paymentId = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({
      where: { token: t },
      include: {
        order: { select: { id: true, code: true, customerId: true, productName: true } },
        store: { select: { id: true, slug: true, name: true, owner: { select: { name: true } } } },
      },
    });
    if (!p) throw notFound();
    if (p.status === "PAID") return p.id; // idempotent: no side effects

    const now = new Date();
    if (p.status === "EXPIRED" || p.expiresAt.getTime() <= now.getTime()) throw expired();

    // Conditional claim: only one confirmation can move PENDING → PAID.
    const claim = await tx.payment.updateMany({
      where: { id: p.id, status: "PENDING", expiresAt: { gt: now } },
      data: { status: "PAID", paidAt: now },
    });
    if (claim.count !== 1) {
      const again = await tx.payment.findUnique({ where: { id: p.id }, select: { status: true } });
      if (again?.status === "PAID") return p.id; // a concurrent confirm won; nothing else to do
      throw expired();
    }

    const amount = money(p.amount);

    if (p.purpose === "ORDER") {
      if (!p.order) throw new AppError("INVALID_STATE", "Payment has no order", 409);
      const orderClaim = await tx.order.updateMany({
        where: { id: p.order.id, status: "PENDING_PAYMENT" },
        data: { status: "PAID", paidAt: now },
      });
      if (orderClaim.count !== 1) throw new AppError("INVALID_STATE", "Order is not awaiting payment", 409);
      await notify(
        {
          target: "CUSTOMER",
          type: "ORDER_PAID",
          storeId: p.storeId,
          customerId: p.order.customerId,
          data: { orderCode: p.order.code, productName: p.order.productName, amount: toMoney(amount) },
        },
        tx,
      );
      return p.id;
    }

    // RESELLER_DEPOSIT: activate the store exactly once; anything else rolls back (no double credit).
    const storeClaim = await tx.store.updateMany({
      where: { id: p.storeId, status: "PENDING_PAYMENT" },
      data: { status: "ACTIVE" },
    });
    if (storeClaim.count !== 1) throw new AppError("INVALID_STATE", "Store is not awaiting its deposit", 409);

    const wallet = await tx.wallet.update({
      where: { storeId: p.storeId },
      data: { depositBalance: { increment: amount } },
      select: { id: true },
    });
    await tx.ledgerEntry.create({
      data: { walletId: wallet.id, type: "DEPOSIT", account: "DEPOSIT", amount, refId: p.id, note: "Reseller deposit" },
    });

    await notify(
      {
        target: "ADMIN",
        type: "NEW_RESELLER",
        data: { resellerName: p.store.owner?.name ?? p.store.name, storeSlug: p.store.slug, storeName: p.store.name },
      },
      tx,
    );
    await notify(
      {
        target: "STORE_OWNER",
        type: "STORE_LIVE",
        storeId: p.storeId,
        data: {
          storeUrl: storeBaseUrl(p.store.slug, env.PUBLIC_WEB_URL),
          dashboardUrl: `${new URL(env.PUBLIC_WEB_URL).origin}/dashboard`,
        },
      },
      tx,
    );
    return p.id;
  });

  return loadPayPageView({ id: paymentId });
}
