/**
 * Internal helpers shared by @shop/core services (Part F contract — paste verbatim). NOT exported from index.ts.
 * Money: Prisma.Decimal only — never Number/parseFloat on money. DTO money = string with 2 dp.
 */
import { Prisma } from "@shop/db";
import type { Banner, Customer, Payment, Store } from "@shop/db";
import { PRESETS } from "./presets";
import { payUrlFor, qrDataUrl } from "./qr";
import type {
  BannerView, CustomerDTO, InputPresetName, OrderStatusName, OrderView, PaymentStatusName, PaymentView, StoreOwnerView, StorePublic, StoreStatusName,
} from "./types";

export type Decimal = Prisma.Decimal;
export const Decimal = Prisma.Decimal;

// ───────────────────────── Money ─────────────────────────

/** Any money-ish value (Decimal, "1.50", or an integer for percent math) → Decimal. */
export function money(v: Prisma.Decimal | string | number): Prisma.Decimal {
  return v instanceof Prisma.Decimal ? v : new Prisma.Decimal(v);
}

/** Round half-up to 2 decimal places. */
export function roundMoney(v: Prisma.Decimal | string): Prisma.Decimal {
  return money(v).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Decimal → DTO string with exactly 2 dp ("1.65"). */
export function toMoney(v: Prisma.Decimal | string): string {
  return money(v).toFixed(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** base × (1 + percent/100), rounded half-up to 2 dp (§4.1). */
export function applyMarkup(base: Prisma.Decimal | string, percent: number): Prisma.Decimal {
  return roundMoney(money(base).mul(money(100 + percent)).div(100));
}

/** Allowed reseller price range for a product (§4.1): base ≤ price ≤ base × (1 + max%). */
export function priceRange(base: Prisma.Decimal | string, maxMarkupPercent: number): { min: Prisma.Decimal; max: Prisma.Decimal } {
  return { min: roundMoney(base), max: applyMarkup(base, maxMarkupPercent) };
}

// ───────────────────────── Misc ─────────────────────────

export function iso(d: Date): string {
  return d.toISOString();
}

export function isoOrNull(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

export function addSeconds(d: Date, seconds: number): Date {
  return new Date(d.getTime() + seconds * 1000);
}

/** Prisma unique-constraint violation (used for ledger idempotency via @@unique([type, refId])). */
export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError
    ? e.code === "P2002"
    : typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/** "jo***@gmail.com" — never return a full email to places that don't need it. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const shown = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${shown}***@${domain}`;
}

// ───────────────────────── Stores ─────────────────────────

export function toStorePublic(s: Store): StorePublic {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    isMain: s.isMain,
    status: s.status as StoreStatusName,
    logoUrl: s.logoUrl,
    primaryColor: s.primaryColor,
    welcomeText: s.welcomeText,
    contactTelegram: s.contactTelegram,
    contactPhone: s.contactPhone,
  };
}

export function toStoreOwnerView(s: Store): StoreOwnerView {
  return { ...toStorePublic(s), notifyEachSale: s.notifyEachSale, ownerId: s.ownerId, createdAt: iso(s.createdAt) };
}

// ───────────────────────── Payments ─────────────────────────

/** Payment → PaymentView with pay URL + QR PNG data URL (§5). */
export async function toPaymentView(p: Payment): Promise<PaymentView> {
  const payUrl = payUrlFor(p.token);
  return {
    id: p.id,
    token: p.token,
    amount: toMoney(p.amount),
    expiresAt: iso(p.expiresAt),
    status: p.status as PaymentStatusName,
    payUrl,
    qrDataUrl: await qrDataUrl(payUrl),
  };
}

// ───────────────────────── Orders ─────────────────────────

/** Use this include on every Order query that is turned into an OrderView. */
export const orderViewInclude = {
  product: { select: { game: { select: { slug: true, inputPreset: true } } } },
  payment: { select: { id: true } },
  store: { select: { slug: true, name: true } },
  customer: { select: { email: true, name: true } },
} satisfies Prisma.OrderInclude;

export type OrderWithView = Prisma.OrderGetPayload<{ include: typeof orderViewInclude }>;

/**
 * Order → OrderView. `staff: true` adds basePrice/profit/store/customer label (admin or owning reseller only).
 * Customer views never contain basePrice or profit.
 */
export function toOrderView(o: OrderWithView, opts: { staff?: boolean } = {}): OrderView {
  const preset = o.product.game.inputPreset as InputPresetName;
  const view: OrderView = {
    id: o.id,
    code: o.code,
    storeId: o.storeId,
    productId: o.productId,
    productName: o.productName,
    gameSlug: o.product.game.slug,
    playerId: o.playerId,
    zoneId: o.zoneId,
    server: o.server,
    playerDisplay: PRESETS[preset].format({
      playerId: o.playerId ?? undefined,
      zoneId: o.zoneId ?? undefined,
      server: o.server ?? undefined,
    }),
    deliveryCode: o.deliveryCode,
    sellPrice: toMoney(o.sellPrice),
    status: o.status as OrderStatusName,
    failReason: o.failReason,
    paidAt: isoOrNull(o.paidAt),
    deliveredAt: isoOrNull(o.deliveredAt),
    createdAt: iso(o.createdAt),
    paymentId: o.payment?.id ?? null,
  };
  if (opts.staff) {
    view.basePrice = toMoney(o.basePrice);
    view.profit = toMoney(o.profit);
    view.storeSlug = o.store.slug;
    view.storeName = o.store.name;
    view.customerLabel = o.customer.email ? maskEmail(o.customer.email) : (o.customer.name ?? "Customer");
  }
  return view;
}

// ───────────────────────── Customers & banners ─────────────────────────

export function toCustomerDTO(c: Customer): CustomerDTO {
  return {
    id: c.id,
    storeId: c.storeId,
    name: c.name,
    email: c.email,
    avatarUrl: c.avatarUrl,
    hasPassword: !!c.passwordHash,
    hasGoogle: !!c.googleSub,
  };
}

export function toBannerView(b: Banner): BannerView {
  return {
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    imageUrl: b.imageUrl,
    linkUrl: b.linkUrl,
    buttonText: b.buttonText,
    sortOrder: b.sortOrder,
    active: b.active,
  };
}
