import { prisma } from "@shop/db";
import { z } from "zod";
import type { Prisma } from "@shop/db";
import { AppError } from "./errors";
import { applyMarkup, isUniqueViolation, money, roundMoney, toMoney } from "./internal";
import { PRESETS } from "./presets";
import {
  GameInput as GameInputSchema,
  GameUpdateInput as GameUpdateInputSchema,
  ProductInput as ProductInputSchema,
  ProductUpdateInput as ProductUpdateInputSchema,
} from "./types";
import type {
  AdminGameRow, AdminProductRow, CatalogGame, CatalogPackage, GameCategoryName, GameInput, GameUpdateInput, InputPresetName,
  ProductInput, ProductUpdateInput,
} from "./types";
export type CatalogOptions = { includeBase?: boolean; category?: GameCategoryName; popularOnly?: boolean; search?: string };

// ───────────────────────── private helpers ─────────────────────────

type PriceContext = { isMain: boolean; markupPercent: number; custom: Map<string, Prisma.Decimal> };

const catalogGameInclude = {
  products: { where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
} satisfies Prisma.GameInclude;
type CatalogGameRow = Prisma.GameGetPayload<{ include: typeof catalogGameInclude }>;

const adminGameInclude = {
  products: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
} satisfies Prisma.GameInclude;
type AdminGameWithProducts = Prisma.GameGetPayload<{ include: typeof adminGameInclude }>;
type ProductRecord = AdminGameWithProducts["products"][number];

/** Loads everything needed to price products for a store (§4.1). */
async function loadPriceContext(storeId: string): Promise<PriceContext> {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  if (store.isMain) return { isMain: true, markupPercent: 0, custom: new Map() };
  const [settings, prices] = await Promise.all([
    prisma.settings.findUnique({ where: { id: 1 }, select: { defaultMarkupPercent: true } }),
    prisma.storeProductPrice.findMany({ where: { storeId }, select: { productId: true, price: true } }),
  ]);
  return {
    isMain: false,
    markupPercent: settings?.defaultMarkupPercent ?? 10,
    custom: new Map(prices.map((p) => [p.productId, p.price])),
  };
}

/** Store price of one product: main → base; reseller → custom price or base × (1 + default%). */
function priceFor(ctx: PriceContext, productId: string, basePrice: Prisma.Decimal): Prisma.Decimal {
  if (ctx.isMain) return roundMoney(basePrice);
  const custom = ctx.custom.get(productId);
  if (!custom) return applyMarkup(basePrice, ctx.markupPercent);
  // never below base (admin may raise basePrice above a saved reseller price) — same rule as createOrder
  return custom.lessThan(basePrice) ? roundMoney(basePrice) : roundMoney(custom);
}

function toCatalogGame(g: CatalogGameRow, ctx: PriceContext, includeBase: boolean): CatalogGame {
  const preset = g.inputPreset as InputPresetName;
  const packages: CatalogPackage[] = g.products.map((p) => {
    const price = priceFor(ctx, p.id, p.basePrice);
    const pkg: CatalogPackage = { id: p.id, name: p.name, price: toMoney(price) };
    if (includeBase) {
      pkg.basePrice = toMoney(p.basePrice);
      pkg.profit = toMoney(price.sub(money(p.basePrice)));
    }
    return pkg;
  });
  return {
    id: g.id,
    slug: g.slug,
    name: g.name,
    imageUrl: g.imageUrl,
    category: g.category as GameCategoryName,
    inputPreset: preset,
    fields: PRESETS[preset].fields,
    aliases: g.aliases,
    popular: g.popular,
    currencyName: g.currencyName,
    tagline: g.tagline,
    packages,
  };
}

function toAdminProductRow(p: ProductRecord): AdminProductRow {
  return { id: p.id, name: p.name, basePrice: toMoney(p.basePrice), active: p.active, sortOrder: p.sortOrder };
}

function toAdminGameRow(g: AdminGameWithProducts): AdminGameRow {
  return {
    id: g.id,
    slug: g.slug,
    name: g.name,
    imageUrl: g.imageUrl,
    category: g.category as GameCategoryName,
    inputPreset: g.inputPreset as InputPresetName,
    aliases: g.aliases,
    popular: g.popular,
    currencyName: g.currencyName,
    tagline: g.tagline,
    active: g.active,
    sortOrder: g.sortOrder,
    products: g.products.map(toAdminProductRow),
  };
}

/** "" / undefined-safe optional text → null when empty. */
function emptyToNull(v: string | undefined): string | null {
  return v && v.length > 0 ? v : null;
}

/** Lower-case, de-duplicated aliases. */
function cleanAliases(aliases: string[]): string[] {
  return Array.from(new Set(aliases.map((a) => a.trim().toLowerCase()).filter((a) => a.length > 0)));
}

function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const r = schema.safeParse(input);
  if (!r.success) throw new AppError("VALIDATION", r.error.issues[0]?.message ?? "Invalid input", 400);
  return r.data;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Does `needle` (lower-case) occur in `hay` (lower-case)? Short needles (< 4 chars) must be a whole word. */
function textMatches(hay: string, needle: string): boolean {
  if (needle.length === 0) return false;
  if (needle.length >= 4) return hay.includes(needle);
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}($|[^a-z0-9])`).test(hay);
}

const activeGameWhere = { active: true, products: { some: { active: true } } } satisfies Prisma.GameWhereInput;

async function loadAdminGame(id: string): Promise<AdminGameRow> {
  const g = await prisma.game.findUnique({ where: { id }, include: adminGameInclude });
  if (!g) throw new AppError("NOT_FOUND", "Game not found", 404);
  return toAdminGameRow(g);
}

// ───────────────────────── storefront ─────────────────────────

/** Active games with ≥1 active product at this store's prices (§4.1), by sortOrder. includeBase = staff only. */
export async function getCatalog(storeId: string, opts?: CatalogOptions): Promise<CatalogGame[]> {
  const ctx = await loadPriceContext(storeId);
  const where: Prisma.GameWhereInput = { ...activeGameWhere };
  if (opts?.category) where.category = opts.category;
  if (opts?.popularOnly) where.popular = true;
  const games = await prisma.game.findMany({ where, include: catalogGameInclude, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const q = opts?.search?.trim().toLowerCase() ?? "";
  const filtered = q
    ? games.filter((g) => g.name.toLowerCase().includes(q) || g.slug.includes(q) || g.aliases.some((a) => a.toLowerCase().includes(q)))
    : games;
  return filtered.map((g) => toCatalogGame(g, ctx, !!opts?.includeBase));
}

/** One active game by slug with store prices, or null. */
export async function getCatalogGame(storeId: string, slug: string, opts?: { includeBase?: boolean }): Promise<CatalogGame | null> {
  const s = slug.trim().toLowerCase();
  if (!s) return null;
  const g = await prisma.game.findFirst({ where: { ...activeGameWhere, slug: s }, include: catalogGameInclude });
  if (!g) return null;
  const ctx = await loadPriceContext(storeId);
  return toCatalogGame(g, ctx, !!opts?.includeBase);
}

/** Alias/name match ("price ml" → MLBB); longest match wins; short aliases (<4 chars) whole-word only. */
export async function findGameByText(storeId: string, text: string): Promise<CatalogGame | null> {
  const hay = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!hay) return null;
  const games = await prisma.game.findMany({ where: activeGameWhere, include: catalogGameInclude, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  let best: CatalogGameRow | null = null;
  let bestLen = 0;
  for (const g of games) {
    const candidates = [g.name, g.slug, ...g.aliases].map((c) => c.toLowerCase().replace(/\s+/g, " ").trim());
    for (const c of candidates) {
      if (c.length > bestLen && textMatches(hay, c)) {
        best = g;
        bestLen = c.length;
      }
    }
  }
  if (!best) return null;
  const ctx = await loadPriceContext(storeId);
  return toCatalogGame(best, ctx, false);
}

/** Store price + base price for a product (main → base; reseller → custom or default markup). NOT_FOUND. */
export async function getStorePrice(storeId: string, productId: string): Promise<{ price: Prisma.Decimal; basePrice: Prisma.Decimal }> {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, basePrice: true } });
  if (!product) throw new AppError("NOT_FOUND", "Product not found", 404);
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  const basePrice = roundMoney(product.basePrice);
  if (store.isMain) return { price: basePrice, basePrice };
  const custom = await prisma.storeProductPrice.findUnique({ where: { storeId_productId: { storeId, productId } }, select: { price: true } });
  if (custom) return { price: custom.price.lessThan(basePrice) ? basePrice : roundMoney(custom.price), basePrice };
  const settings = await prisma.settings.findUnique({ where: { id: 1 }, select: { defaultMarkupPercent: true } });
  return { price: applyMarkup(basePrice, settings?.defaultMarkupPercent ?? 10), basePrice };
}

// ───────────────────────── admin ─────────────────────────

/** Admin: all games incl. inactive, with products. */
export async function adminListGames(): Promise<AdminGameRow[]> {
  const games = await prisma.game.findMany({ include: adminGameInclude, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return games.map(toAdminGameRow);
}

/** Admin: one game with products. NOT_FOUND. */
export async function adminGetGame(id: string): Promise<AdminGameRow> {
  return loadAdminGame(id);
}

/** Admin create (SLUG_TAKEN). */
export async function adminCreateGame(input: GameInput): Promise<AdminGameRow> {
  const data = parseOrThrow(GameInputSchema, input);
  const taken = await prisma.game.findUnique({ where: { slug: data.slug }, select: { id: true } });
  if (taken) throw new AppError("SLUG_TAKEN", "That slug is already used by another game", 409);
  try {
    const g = await prisma.game.create({
      data: {
        slug: data.slug,
        name: data.name,
        imageUrl: emptyToNull(data.imageUrl),
        category: data.category,
        inputPreset: data.inputPreset,
        popular: data.popular,
        aliases: cleanAliases(data.aliases),
        currencyName: emptyToNull(data.currencyName),
        tagline: emptyToNull(data.tagline),
        active: data.active,
        sortOrder: data.sortOrder,
      },
      include: adminGameInclude,
    });
    return toAdminGameRow(g);
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("SLUG_TAKEN", "That slug is already used by another game", 409);
    throw e;
  }
}

/** Admin update (only fields sent). */
export async function adminUpdateGame(id: string, input: GameUpdateInput): Promise<AdminGameRow> {
  const data = parseOrThrow(GameUpdateInputSchema, input);
  const existing = await prisma.game.findUnique({ where: { id }, select: { id: true, slug: true } });
  if (!existing) throw new AppError("NOT_FOUND", "Game not found", 404);
  if (data.slug !== undefined && data.slug !== existing.slug) {
    const taken = await prisma.game.findUnique({ where: { slug: data.slug }, select: { id: true } });
    if (taken && taken.id !== id) throw new AppError("SLUG_TAKEN", "That slug is already used by another game", 409);
  }
  const update: Prisma.GameUpdateInput = {};
  if (data.slug !== undefined) update.slug = data.slug;
  if (data.name !== undefined) update.name = data.name;
  if (data.imageUrl !== undefined) update.imageUrl = emptyToNull(data.imageUrl);
  if (data.category !== undefined) update.category = data.category;
  if (data.inputPreset !== undefined) update.inputPreset = data.inputPreset;
  if (data.popular !== undefined) update.popular = data.popular;
  if (data.aliases !== undefined) update.aliases = cleanAliases(data.aliases);
  if (data.currencyName !== undefined) update.currencyName = emptyToNull(data.currencyName);
  if (data.tagline !== undefined) update.tagline = emptyToNull(data.tagline);
  if (data.active !== undefined) update.active = data.active;
  if (data.sortOrder !== undefined) update.sortOrder = data.sortOrder;
  try {
    const g = await prisma.game.update({ where: { id }, data: update, include: adminGameInclude });
    return toAdminGameRow(g);
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("SLUG_TAKEN", "That slug is already used by another game", 409);
    throw e;
  }
}

/** Admin create product. */
export async function adminCreateProduct(input: ProductInput): Promise<AdminProductRow> {
  const data = parseOrThrow(ProductInputSchema, input);
  const game = await prisma.game.findUnique({ where: { id: data.gameId }, select: { id: true } });
  if (!game) throw new AppError("NOT_FOUND", "Game not found", 404);
  const p = await prisma.product.create({
    data: {
      gameId: data.gameId,
      name: data.name,
      basePrice: roundMoney(data.basePrice),
      active: data.active,
      sortOrder: data.sortOrder,
    },
  });
  return toAdminProductRow(p);
}

/** Admin update product. */
export async function adminUpdateProduct(id: string, input: ProductUpdateInput): Promise<AdminProductRow> {
  const data = parseOrThrow(ProductUpdateInputSchema, input);
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError("NOT_FOUND", "Product not found", 404);
  const update: Prisma.ProductUpdateInput = {};
  if (data.name !== undefined) update.name = data.name;
  if (data.basePrice !== undefined) update.basePrice = roundMoney(data.basePrice);
  if (data.active !== undefined) update.active = data.active;
  if (data.sortOrder !== undefined) update.sortOrder = data.sortOrder;
  const p = await prisma.product.update({ where: { id }, data: update });
  return toAdminProductRow(p);
}
