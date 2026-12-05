import type { Prisma } from "@shop/db";
import type { AdminGameRow, AdminProductRow, CatalogGame, GameCategoryName, GameInput, GameUpdateInput, ProductInput, ProductUpdateInput } from "./types";
export type CatalogOptions = { includeBase?: boolean; category?: GameCategoryName; popularOnly?: boolean; search?: string };
/** Active games with ≥1 active product at this store's prices (§4.1), by sortOrder. includeBase = staff only. */
export async function getCatalog(storeId: string, opts?: CatalogOptions): Promise<CatalogGame[]> { throw new Error("NOT_IMPLEMENTED"); }
/** One active game by slug with store prices, or null. */
export async function getCatalogGame(storeId: string, slug: string, opts?: { includeBase?: boolean }): Promise<CatalogGame | null> { throw new Error("NOT_IMPLEMENTED"); }
/** Alias/name match ("price ml" → MLBB); longest match wins; short aliases (<4 chars) whole-word only. */
export async function findGameByText(storeId: string, text: string): Promise<CatalogGame | null> { throw new Error("NOT_IMPLEMENTED"); }
/** Store price + base price for a product (main → base; reseller → custom or default markup). NOT_FOUND. */
export async function getStorePrice(storeId: string, productId: string): Promise<{ price: Prisma.Decimal; basePrice: Prisma.Decimal }> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin: all games incl. inactive, with products. */
export async function adminListGames(): Promise<AdminGameRow[]> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin: one game with products. NOT_FOUND. */
export async function adminGetGame(id: string): Promise<AdminGameRow> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin create (SLUG_TAKEN). */
export async function adminCreateGame(input: GameInput): Promise<AdminGameRow> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin update (only fields sent). */
export async function adminUpdateGame(id: string, input: GameUpdateInput): Promise<AdminGameRow> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin create product. */
export async function adminCreateProduct(input: ProductInput): Promise<AdminProductRow> { throw new Error("NOT_IMPLEMENTED"); }
/** Admin update product. */
export async function adminUpdateProduct(id: string, input: ProductUpdateInput): Promise<AdminProductRow> { throw new Error("NOT_IMPLEMENTED"); }

