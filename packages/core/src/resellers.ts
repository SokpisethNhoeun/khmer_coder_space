import { Prisma, prisma } from "@shop/db";
import type { Payment, Settings } from "@shop/db";
import { z } from "zod";
import { hashPassword, randomToken } from "./crypto";
import { AppError } from "./errors";
import { addMinutes, applyMarkup, iso, isUniqueViolation, money, priceRange, toMoney, toPaymentView, toStoreOwnerView } from "./internal";
import type { DbClient } from "./internal-types";
import { RESERVED_SLUGS, SLUG_REGEX } from "./tenant";
import { BrandingInput as BrandingInputSchema, Email, Id, MoneyString, PersonName, Phone, ResellerUpgradeInput as ResellerUpgradeInputSchema, STORE_STATUSES, StoreName, StoreSlugInput } from "./types";
import type { StoreOwnerView } from "./types";
import type { BrandingInput, DepositStatusView, PaymentView, ResellerPriceRow, ResellerRegisterInput, ResellerRow, ResellerUpgradeInput, StoreStatusName } from "./types";

// ───────────────────────── Private helpers ─────────────────────────

const SETTINGS_ID = 1;
const DEPOSIT_TTL_MINUTES = 30;
const EMAIL_TAKEN_MESSAGE = "This email already has a staff account. Log in at /staff/login";
const SLUG_TAKEN_MESSAGE = "This subdomain is already taken";

/** Defensive backend re-validation of the server-side registerReseller input. */
const RegisterSchema = z.object({
  name: PersonName,
  email: Email,
  phone: Phone,
  storeName: StoreName,
  slug: StoreSlugInput,
  passwordHash: z.string().min(1).max(255).optional(),
  googleSub: z.string().trim().min(1).max(255).optional(),
});

const SetPricesRowsSchema = z
  .array(z.object({ productId: Id, price: MoneyString }))
  .min(1, "Nothing to save")
  .max(500, "Too many rows");

const ListFilterSchema = z
  .object({
    status: z.enum(STORE_STATUSES).optional(),
    search: z.string().trim().max(100).optional(),
  })
  .optional();

function validationError(error: z.ZodError, fallback: string): AppError {
  return new AppError("VALIDATION", error.issues[0]?.message ?? fallback);
}

/** VALIDATION error as "<field>: <message>" (same shape as the API's ZodError mapping) so forms can show it on the field. */
function fieldValidationError(error: z.ZodError, fallback: string): AppError {
  const first = error.issues[0];
  if (!first) return new AppError("VALIDATION", fallback);
  const where = first.path.length ? `${first.path.join(".")}: ` : "";
  return new AppError("VALIDATION", `${where}${first.message}`);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Settings row 1 (created with defaults when missing). Works with the root client or a tx client. */
async function loadSettings(db: DbClient): Promise<Settings> {
  return db.settings.upsert({ where: { id: SETTINGS_ID }, update: {}, create: { id: SETTINGS_ID } });
}

/** Regex + reserved check only (no DB). */
function slugFormatProblem(slug: string): string | null {
  if (!SLUG_REGEX.test(slug)) return "Use 3-20 characters: a-z, 0-9 and inner hyphens";
  if (RESERVED_SLUGS.includes(slug)) return "This subdomain is reserved";
  return null;
}

/** Which unique field a P2002 error refers to (Prisma meta shape differs between engines/adapters). */
function uniqueTarget(e: unknown): string {
  if (typeof e !== "object" || e === null) return "";
  const meta = (e as { meta?: unknown }).meta;
  let text = "";
  try {
    text = JSON.stringify(meta ?? {});
  } catch {
    text = "";
  }
  const message = (e as { message?: unknown }).message;
  return `${text} ${typeof message === "string" ? message : ""}`;
}

/** Map a P2002 from the registration tx to EMAIL_TAKEN / SLUG_TAKEN; anything else is rethrown untouched. */
function mapRegistrationConflict(e: unknown): never {
  if (isUniqueViolation(e)) {
    const target = uniqueTarget(e);
    if (/slug/i.test(target)) throw new AppError("SLUG_TAKEN", SLUG_TAKEN_MESSAGE, 409);
    if (/email|googleSub|google_sub/i.test(target)) throw new AppError("EMAIL_TAKEN", EMAIL_TAKEN_MESSAGE, 409);
  }
  throw e;
}

async function createDepositPayment(db: DbClient, storeId: string): Promise<Payment> {
  const settings = await loadSettings(db);
  return db.payment.create({
    data: {
      purpose: "RESELLER_DEPOSIT",
      amount: settings.resellerDeposit,
      status: "PENDING",
      token: randomToken(),
      expiresAt: addMinutes(new Date(), DEPOSIT_TTL_MINUTES),
      storeId,
    },
  });
}

const priceProductInclude = {
  game: { select: { slug: true, name: true, sortOrder: true } },
} satisfies Prisma.ProductInclude;

type PriceProduct = Prisma.ProductGetPayload<{ include: typeof priceProductInclude }>;

/** Products a reseller can price: active product of an active game. */
const activeProductWhere = { active: true, game: { active: true } } satisfies Prisma.ProductWhereInput;

function toPriceRow(p: PriceProduct, custom: Prisma.Decimal | undefined, settings: Settings): ResellerPriceRow {
  const base = money(p.basePrice);
  const price = custom ?? applyMarkup(base, settings.defaultMarkupPercent);
  const { min, max } = priceRange(base, settings.maxMarkupPercent);
  return {
    productId: p.id,
    gameSlug: p.game.slug,
    gameName: p.game.name,
    productName: p.name,
    basePrice: toMoney(base),
    price: toMoney(price),
    minPrice: toMoney(min),
    maxPrice: toMoney(max),
    profit: toMoney(money(price).sub(base)),
    isCustom: custom !== undefined,
  };
}

async function requireResellerStore(storeId: string): Promise<{ id: string; isMain: boolean }> {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  if (store.isMain) throw new AppError("FORBIDDEN", "The main store has no reseller prices", 403);
  return store;
}

// ───────────────────────── Public API ─────────────────────────

/** Regex + reserved + taken. */
export async function checkSlug(slug: string): Promise<{ available: boolean; reason?: string }> {
  const normalized = typeof slug === "string" ? slug.trim().toLowerCase() : "";
  const problem = slugFormatProblem(normalized);
  if (problem) return { available: false, reason: problem };
  const existing = await prisma.store.findUnique({ where: { slug: normalized }, select: { id: true } });
  if (existing) return { available: false, reason: SLUG_TAKEN_MESSAGE };
  return { available: true };
}

/** ONE tx: User(RESELLER, emailVerifiedAt, googleSub?) + Store(PENDING_PAYMENT) + Wallet(0,0) + Payment(RESELLER_DEPOSIT, +30 min). EMAIL_TAKEN / SLUG_TAKEN. Needs passwordHash or googleSub. */
export async function registerReseller(input: ResellerRegisterInput & { googleSub?: string }): Promise<{ userId: string; storeId: string; payment: PaymentView }> {
  const parsed = RegisterSchema.safeParse(input);
  if (!parsed.success) throw fieldValidationError(parsed.error, "Invalid registration details");
  const data = parsed.data;
  const email = normalizeEmail(data.email);
  if (!data.passwordHash && !data.googleSub) {
    throw new AppError("VALIDATION", "A password or a Google account is required");
  }

  // Pre-checks (friendly errors); the unique constraints remain the final guard below.
  const slugCheck = await checkSlug(data.slug);
  if (!slugCheck.available) {
    if (slugFormatProblem(data.slug)) throw new AppError("VALIDATION", `slug: ${slugCheck.reason ?? "Invalid subdomain"}`);
    throw new AppError("SLUG_TAKEN", SLUG_TAKEN_MESSAGE, 409);
  }
  const emailOwner = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (emailOwner) throw new AppError("EMAIL_TAKEN", EMAIL_TAKEN_MESSAGE, 409);
  if (data.googleSub) {
    const googleOwner = await prisma.user.findUnique({ where: { googleSub: data.googleSub }, select: { id: true } });
    if (googleOwner) throw new AppError("EMAIL_TAKEN", EMAIL_TAKEN_MESSAGE, 409);
  }

  let result: { userId: string; storeId: string; payment: Payment };
  try {
    result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name: data.name,
          phone: data.phone,
          role: "RESELLER",
          passwordHash: data.passwordHash ?? null,
          googleSub: data.googleSub ?? null,
          emailVerifiedAt: new Date(),
        },
      });
      const store = await tx.store.create({
        data: {
          slug: data.slug,
          name: data.storeName,
          isMain: false,
          status: "PENDING_PAYMENT",
          ownerId: user.id,
        },
      });
      await tx.wallet.create({
        data: { storeId: store.id, depositBalance: new Prisma.Decimal(0), earningsBalance: new Prisma.Decimal(0) },
      });
      const payment = await createDepositPayment(tx, store.id);
      return { userId: user.id, storeId: store.id, payment };
    });
  } catch (e) {
    mapRegistrationConflict(e);
  }

  return { userId: result.userId, storeId: result.storeId, payment: await toPaymentView(result.payment) };
}

/** §4.13: main-store customer → reseller (name from the form; email/googleSub from the customer row; password required unless googleSub). */
export async function upgradeCustomerToReseller(customerId: string, input: ResellerUpgradeInput): Promise<{ userId: string; storeId: string; payment: PaymentView }> {
  const parsed = ResellerUpgradeInputSchema.safeParse(input);
  if (!parsed.success) throw fieldValidationError(parsed.error, "Invalid details");
  const data = parsed.data;

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { store: { select: { isMain: true } } },
  });
  if (!customer) throw new AppError("NOT_FOUND", "Customer not found", 404);
  if (!customer.store.isMain) throw new AppError("FORBIDDEN", "Only main-store customers can become resellers", 403);
  if (!customer.email) throw new AppError("VALIDATION", "Your account has no email address");
  // A Google link implies a verified email (the OAuth callback requires email_verified).
  if (!customer.emailVerifiedAt && !customer.googleSub) {
    throw new AppError("EMAIL_NOT_VERIFIED", "Verify your email first");
  }
  if (!customer.googleSub && !data.password) throw new AppError("VALIDATION", "password: Password is required");

  // The name entered on the form is used for the new reseller User only; the customer row stays unchanged.
  const passwordHash = data.password ? await hashPassword(data.password) : undefined;

  return registerReseller({
    name: data.name,
    email: customer.email,
    phone: data.phone,
    storeName: data.storeName,
    slug: data.slug,
    passwordHash,
    googleSub: customer.googleSub ?? undefined,
  });
}

/** Open deposit payment or a new one (store must be PENDING_PAYMENT). */
export async function regenerateDepositPayment(storeId: string): Promise<PaymentView> {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { status: true, isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  if (store.isMain || store.status !== "PENDING_PAYMENT") {
    throw new AppError("INVALID_STATE", "This store is not waiting for a deposit", 409);
  }
  const open = await prisma.payment.findFirst({
    where: { storeId, purpose: "RESELLER_DEPOSIT", status: "PENDING", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (open) return toPaymentView(open);
  const created = await createDepositPayment(prisma, storeId);
  return toPaymentView(created);
}

/** Store status + latest deposit payment. */
export async function getDepositStatus(storeId: string): Promise<DepositStatusView> {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { status: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  const latest = await prisma.payment.findFirst({
    where: { storeId, purpose: "RESELLER_DEPOSIT" },
    orderBy: { createdAt: "desc" },
  });
  return {
    storeStatus: store.status as StoreStatusName,
    payment: latest ? await toPaymentView(latest) : null,
  };
}

/** Name/logo/color/welcome (subdomain fixed). */
export async function updateBranding(storeId: string, input: BrandingInput): Promise<StoreOwnerView> {
  const parsed = BrandingInputSchema.safeParse(input);
  if (!parsed.success) throw validationError(parsed.error, "Invalid branding");
  const data = parsed.data;

  const existing = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true } });
  if (!existing) throw new AppError("NOT_FOUND", "Store not found", 404);

  const update: Prisma.StoreUpdateInput = {};
  if (data.name !== undefined) update.name = data.name;
  if (data.logoUrl !== undefined) update.logoUrl = data.logoUrl === "" ? null : data.logoUrl;
  if (data.primaryColor !== undefined) update.primaryColor = data.primaryColor.toLowerCase();
  if (data.welcomeText !== undefined) update.welcomeText = data.welcomeText === "" ? null : data.welcomeText;

  const store = await prisma.store.update({ where: { id: storeId }, data: update });
  return toStoreOwnerView(store);
}

/** "Email me on every sale". */
export async function setNotifyEachSale(storeId: string, on: boolean): Promise<void> {
  const parsed = z.boolean().safeParse(on);
  if (!parsed.success) throw new AppError("VALIDATION", "Invalid setting");
  const { count } = await prisma.store.updateMany({ where: { id: storeId }, data: { notifyEachSale: parsed.data } });
  if (count === 0) throw new AppError("NOT_FOUND", "Store not found", 404);
}

/** All active products with base/min/max/profit. */
export async function getResellerPrices(storeId: string): Promise<ResellerPriceRow[]> {
  await requireResellerStore(storeId);
  const [settings, products, custom] = await Promise.all([
    loadSettings(prisma),
    prisma.product.findMany({
      where: activeProductWhere,
      include: priceProductInclude,
      orderBy: [{ game: { sortOrder: "asc" } }, { game: { name: "asc" } }, { sortOrder: "asc" }, { basePrice: "asc" }],
    }),
    prisma.storeProductPrice.findMany({ where: { storeId }, select: { productId: true, price: true } }),
  ]);
  const customMap = new Map<string, Prisma.Decimal>(custom.map((c) => [c.productId, money(c.price)]));
  return products.map((p) => toPriceRow(p, customMap.get(p.id), settings));
}

/** Bulk upsert; any row out of range → PRICE_OUT_OF_RANGE and nothing saved. */
export async function setResellerPrices(storeId: string, rows: { productId: string; price: string }[]): Promise<ResellerPriceRow[]> {
  const parsed = SetPricesRowsSchema.safeParse(rows);
  if (!parsed.success) throw validationError(parsed.error, "Invalid prices");
  const input = parsed.data;

  const seen = new Set<string>();
  for (const row of input) {
    if (seen.has(row.productId)) throw new AppError("VALIDATION", "Each product may appear only once");
    seen.add(row.productId);
  }

  await requireResellerStore(storeId);
  const settings = await loadSettings(prisma);
  const products = await prisma.product.findMany({
    where: { ...activeProductWhere, id: { in: [...seen] } },
    include: priceProductInclude,
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Validate EVERY row before writing anything.
  const toSave: { productId: string; price: Prisma.Decimal }[] = [];
  for (const row of input) {
    const product = byId.get(row.productId);
    if (!product) throw new AppError("NOT_FOUND", "Product not found or inactive", 404);
    const price = money(row.price);
    const { min, max } = priceRange(product.basePrice, settings.maxMarkupPercent);
    if (price.lt(min) || price.gt(max)) {
      throw new AppError(
        "PRICE_OUT_OF_RANGE",
        `${product.game.name} ${product.name}: price must be between ${toMoney(min)} and ${toMoney(max)}`,
      );
    }
    toSave.push({ productId: row.productId, price: price.toDecimalPlaces(2) });
  }

  await prisma.$transaction(
    toSave.map((r) =>
      prisma.storeProductPrice.upsert({
        where: { storeId_productId: { storeId, productId: r.productId } },
        update: { price: r.price },
        create: { storeId, productId: r.productId, price: r.price },
      }),
    ),
  );

  return getResellerPrices(storeId);
}

/** Admin list. */
export async function listResellers(filter?: { status?: StoreStatusName; search?: string }): Promise<ResellerRow[]> {
  const parsed = ListFilterSchema.safeParse(filter);
  if (!parsed.success) throw validationError(parsed.error, "Invalid filter");
  const f = parsed.data ?? {};

  const where: Prisma.StoreWhereInput = { isMain: false, ownerId: { not: null } };
  if (f.status) where.status = f.status;
  if (f.search) {
    const q = f.search;
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { owner: { is: { email: { contains: q, mode: "insensitive" } } } },
      { owner: { is: { name: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const stores = await prisma.store.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true } },
      wallet: { select: { depositBalance: true, earningsBalance: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  if (stores.length === 0) return [];

  const sales = await prisma.order.groupBy({
    by: ["storeId"],
    where: { status: "DELIVERED", storeId: { in: stores.map((s) => s.id) } },
    _count: { _all: true },
    _sum: { sellPrice: true },
  });
  const salesMap = new Map(sales.map((s) => [s.storeId, s]));

  const out: ResellerRow[] = [];
  for (const s of stores) {
    if (!s.owner) continue;
    const agg = salesMap.get(s.id);
    out.push({
      storeId: s.id,
      slug: s.slug,
      storeName: s.name,
      status: s.status as StoreStatusName,
      ownerId: s.owner.id,
      ownerName: s.owner.name,
      ownerEmail: s.owner.email,
      ownerPhone: s.owner.phone,
      depositBalance: toMoney(s.wallet?.depositBalance ?? new Prisma.Decimal(0)),
      earningsBalance: toMoney(s.wallet?.earningsBalance ?? new Prisma.Decimal(0)),
      deliveredOrders: agg?._count._all ?? 0,
      salesTotal: toMoney(agg?._sum.sellPrice ?? new Prisma.Decimal(0)),
      createdAt: iso(s.createdAt),
    });
  }
  return out;
}

/** Admin Suspend/Activate (ACTIVE ↔ SUSPENDED only). */
export async function setStoreStatus(storeId: string, status: "ACTIVE" | "SUSPENDED"): Promise<void> {
  const parsed = z.enum(["ACTIVE", "SUSPENDED"]).safeParse(status);
  if (!parsed.success) throw new AppError("VALIDATION", "Status must be ACTIVE or SUSPENDED");
  const target = parsed.data;

  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  if (store.isMain) throw new AppError("FORBIDDEN", "The main store cannot be suspended", 403);

  const from = target === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
  const { count } = await prisma.store.updateMany({
    where: { id: storeId, isMain: false, status: from },
    data: { status: target },
  });
  if (count === 0) {
    throw new AppError("INVALID_STATE", target === "SUSPENDED" ? "Only an active store can be suspended" : "Only a suspended store can be activated", 409);
  }
}
