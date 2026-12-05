/**
 * DTOs + zod input schemas for @shop/core (§5). CLIENT-SAFE: only zod at runtime, no DB imports.
 * Money is always a string in DTOs ("1.65").
 */
import { z } from "zod";
import { RESERVED_SLUGS, SLUG_REGEX } from "./tenant";

// ───────────────────────── Enum mirrors (string unions, match Prisma §3) ─────────────────────────
export const ROLES = ["ADMIN", "RESELLER"] as const;
export const STORE_STATUSES = ["PENDING_PAYMENT", "ACTIVE", "SUSPENDED", "CLOSING", "CLOSED"] as const;
export const ORDER_STATUSES = [
  "PENDING_PAYMENT", "PAID", "PROCESSING", "DELIVERED", "FAILED", "REFUNDED", "EXPIRED", "CANCELLED",
] as const;
export const PAYMENT_STATUSES = ["PENDING", "PAID", "EXPIRED"] as const;
export const PAYMENT_PURPOSES = ["ORDER", "RESELLER_DEPOSIT"] as const;
export const LEDGER_TYPES = [
  "DEPOSIT", "PROFIT", "WITHDRAWAL", "WITHDRAWAL_REVERSAL", "DEPOSIT_REFUND", "DEPOSIT_REFUND_REVERSAL", "ADJUSTMENT",
] as const;
export const WALLET_ACCOUNTS = ["DEPOSIT", "EARNINGS"] as const;
export const WITHDRAWAL_STATUSES = ["PENDING", "PAID", "REJECTED"] as const;
export const GAME_CATEGORIES = ["MOBILE", "PC", "VOUCHER"] as const;
export const INPUT_PRESETS = ["PLAYER_ID", "PLAYER_ID_ZONE", "UID_SERVER", "RIOT_ID", "PLAYER_TAG", "NONE"] as const;
export const WITHDRAWAL_METHODS = ["ABA", "ACLEDA", "Wing", "KHQR"] as const;

export type RoleName = (typeof ROLES)[number];
export type StoreStatusName = (typeof STORE_STATUSES)[number];
export type OrderStatusName = (typeof ORDER_STATUSES)[number];
export type PaymentStatusName = (typeof PAYMENT_STATUSES)[number];
export type PaymentPurposeName = (typeof PAYMENT_PURPOSES)[number];
export type LedgerTypeName = (typeof LEDGER_TYPES)[number];
export type WalletAccountName = (typeof WALLET_ACCOUNTS)[number];
export type WithdrawalStatusName = (typeof WITHDRAWAL_STATUSES)[number];
export type GameCategoryName = (typeof GAME_CATEGORIES)[number];
export type InputPresetName = (typeof INPUT_PRESETS)[number];
export type WithdrawalMethod = (typeof WITHDRAWAL_METHODS)[number];

export type Money = string;
export type ReportRange = "today" | "7d" | "30d";

// ───────────────────────── DTOs ─────────────────────────
export type StorePublic = {
  id: string;
  slug: string;
  name: string;
  isMain: boolean;
  status: StoreStatusName;
  logoUrl: string | null;
  primaryColor: string;
  welcomeText: string | null;
  contactTelegram: string | null;
  contactPhone: string | null;
};

/** Store as seen by its owner (dashboard) or admin. */
export type StoreOwnerView = StorePublic & { notifyEachSale: boolean; ownerId: string | null; createdAt: string };

export type CatalogPackage = {
  id: string;
  name: string;
  price: Money;
  /** Only when getCatalog(..., { includeBase: true }) — staff views. Never sent to customers of reseller stores. */
  basePrice?: Money;
  profit?: Money;
};

export type CatalogGame = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  category: GameCategoryName;
  inputPreset: InputPresetName;
  fields: import("./presets").FieldSpec[];
  aliases: string[];
  popular: boolean;
  currencyName: string | null;
  tagline: string | null;
  packages: CatalogPackage[];
};

export type AdminProductRow = { id: string; name: string; basePrice: Money; active: boolean; sortOrder: number };
export type AdminGameRow = {
  id: string; slug: string; name: string; imageUrl: string | null; category: GameCategoryName; inputPreset: InputPresetName;
  aliases: string[]; popular: boolean; currencyName: string | null; tagline: string | null; active: boolean; sortOrder: number;
  products: AdminProductRow[];
};

export type CustomerDTO = {
  id: string;
  storeId: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
  hasGoogle: boolean;
};

export type StaffUserDTO = {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  storeId: string | null;
  storeSlug: string | null;
  storeStatus: StoreStatusName | null;
};

export type StaffSession = { userId: string; role: RoleName; storeId?: string };

export type OrderView = {
  id: string;
  code: string;
  storeId: string;
  productId: string;
  productName: string;
  gameSlug: string | null;
  playerId: string | null;
  zoneId: string | null;
  server: string | null;
  /** Preset-formatted player display, e.g. "12345678 (1234)" or "Gift card". */
  playerDisplay: string;
  deliveryCode: string | null;
  sellPrice: Money;
  status: OrderStatusName;
  failReason: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  paymentId: string | null;
  /** Staff-only fields (admin / owning reseller). Never set in customer views. */
  basePrice?: Money;
  profit?: Money;
  storeSlug?: string;
  storeName?: string;
  customerLabel?: string; // masked email or name — staff views only
};

export type PaymentView = {
  id: string;
  token: string;
  amount: Money;
  expiresAt: string;
  status: PaymentStatusName;
  payUrl: string;
  qrDataUrl: string;
};

export type PayPageView = {
  merchantName: string;
  amount: Money;
  currency: string;
  purpose: PaymentPurposeName;
  orderCode: string | null;
  status: PaymentStatusName;
  expiresAt: string;
};

export type ResellerPriceRow = {
  productId: string;
  gameSlug: string;
  gameName: string;
  productName: string;
  basePrice: Money;
  price: Money;
  minPrice: Money;
  maxPrice: Money;
  profit: Money;
  isCustom: boolean;
};

export type ResellerRow = {
  storeId: string;
  slug: string;
  storeName: string;
  status: StoreStatusName;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string | null;
  depositBalance: Money;
  earningsBalance: Money;
  deliveredOrders: number;
  salesTotal: Money;
  createdAt: string;
};

export type LedgerView = {
  id: string;
  type: LedgerTypeName;
  account: WalletAccountName;
  amount: Money;
  refId: string | null;
  note: string | null;
  createdAt: string;
};

export type WalletView = { depositBalance: Money; earningsBalance: Money; ledger: LedgerView[] };

export type WithdrawalView = {
  id: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
  source: WalletAccountName;
  amount: Money;
  method: string;
  accountInfo: string;
  status: WithdrawalStatusName;
  adminNote: string | null;
  createdAt: string;
  processedAt: string | null;
};

export type SettingsView = {
  shopName: string;
  merchantName: string;
  defaultMarkupPercent: number;
  maxMarkupPercent: number;
  resellerDeposit: Money;
  minWithdrawal: Money;
};

export type SalesSummary = {
  orders: number;
  revenue: Money;
  profit: Money;
  byStatus: Record<OrderStatusName, number>;
};

export type TopProductRow = { productName: string; count: number; revenue: Money };
export type SalesDayRow = { date: string; orders: number; revenue: Money; profit: Money };
export type SuspiciousGroup = { reason: string; orders: OrderView[] };

export type BannerView = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  buttonText: string | null;
  sortOrder: number;
  active: boolean;
};

export type DepositStatusView = { storeStatus: StoreStatusName; payment: PaymentView | null };

export type AccountView = { name: string | null; maskedEmail: string; hasPassword: boolean; hasGoogle: boolean };
export type SavedIds = Record<string, { playerId?: string; zoneId?: string; server?: string }>;

// ───────────────────────── Emails (§7.2) ─────────────────────────
export const EMAIL_TYPES = [
  "OTP_CODE", "ORDER_PAID", "ORDER_DELIVERED", "ORDER_FAILED", "ORDER_FAILED_ADMIN", "NEW_RESELLER", "STORE_LIVE",
  "NEW_SALE", "WITHDRAWAL_REQUESTED", "WITHDRAWAL_PAID", "WITHDRAWAL_REJECTED", "STORE_CLOSED", "BROADCAST", "HELP_REQUEST",
] as const;
/** Exact `data` keys each template reads (all strings; money as "1.50"). notify() callers MUST pass these keys. */
export const EMAIL_DATA_KEYS: Record<(typeof EMAIL_TYPES)[number], readonly string[]> = {
  OTP_CODE: ["code"],
  ORDER_PAID: ["orderCode", "productName", "amount"],
  ORDER_DELIVERED: ["orderCode", "productName", "playerDisplay", "deliveryCode", "ordersUrl"],
  ORDER_FAILED: ["orderCode", "productName", "reason"],
  ORDER_FAILED_ADMIN: ["orderCode", "productName", "amount", "storeSlug", "reason", "adminUrl"],
  NEW_RESELLER: ["resellerName", "storeSlug", "storeName"],
  STORE_LIVE: ["storeUrl", "dashboardUrl"],
  NEW_SALE: ["orderCode", "profit", "earningsBalance"],
  WITHDRAWAL_REQUESTED: ["amount", "source", "storeSlug", "resellerName", "adminUrl"],
  WITHDRAWAL_PAID: ["amount", "source", "note"],
  WITHDRAWAL_REJECTED: ["amount", "source", "note"],
  STORE_CLOSED: ["storeSlug"],
  BROADCAST: ["subject", "text"],
  HELP_REQUEST: ["customerLabel", "storeSlug", "message"],
};
export type EmailType = (typeof EMAIL_TYPES)[number];
export type RenderedEmail = { subject: string; text: string; html: string };
/** Context for rendering: brand = sender/store name shown in the email (white-label). */
export type EmailContext = { brand: string; data: Record<string, string> };

// ───────────────────────── zod building blocks ─────────────────────────
export const MoneyString = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter an amount like 1.50");
export const Email = z.string().trim().toLowerCase().email("Enter a valid email").max(254);
export const Password = z.string().min(8, "Password must be at least 8 characters").max(128);
export const Name = z.string().trim().min(1, "Required").max(80);
export const Phone = z.string().trim().regex(/^\+?[0-9 ]{6,20}$/, "Enter a valid phone number");
export const SlugInput = z.string().trim().toLowerCase().min(3).max(20);

/** C0/C1 control chars, zero-width / bidi / invisible format chars, BOM. */
const INVISIBLE_CHARS = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/u;
/** Letters (any script, incl. Khmer combining marks), digits, spaces and simple punctuation. */
const STORE_NAME_CHARS = /^[\p{L}\p{M}\p{N} &'.,!?()#+:\/_-]+$/u;
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** Person name (reseller owner): trimmed, 1-80, no control/invisible chars, no < >. */
export const PersonName = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(80, "Name must be at most 80 characters")
  .superRefine((v, ctx) => {
    if (INVISIBLE_CHARS.test(v)) ctx.addIssue({ code: "custom", message: "Name contains invisible or control characters" });
    else if (/[<>]/.test(v)) ctx.addIssue({ code: "custom", message: "Name cannot contain < or >" });
    else if (!/\p{L}/u.test(v)) ctx.addIssue({ code: "custom", message: "Name must contain letters" });
  });

/** Store display name — shared by reseller register (email + Google) and upgrade. Trimmed, 2-40, plain characters only. */
export const StoreName = z
  .string()
  .trim()
  .min(1, "Store name is required")
  .min(2, "Store name must be at least 2 characters")
  .max(40, "Store name must be at most 40 characters")
  .superRefine((v, ctx) => {
    let message: string | null = null;
    if (INVISIBLE_CHARS.test(v)) message = "Store name contains invisible or control characters";
    else if (/[<>]/.test(v)) message = "Store name cannot contain < or >";
    else if (!STORE_NAME_CHARS.test(v)) message = "Use letters, numbers, spaces and simple punctuation (& ' . , ! ? ( ) # + : / _ -)";
    else if (!HAS_LETTER_OR_DIGIT.test(v)) message = "Store name must contain letters or numbers";
    else if (/ {2,}/.test(v)) message = "Store name cannot contain double spaces";
    if (message) ctx.addIssue({ code: "custom", message });
  });

/** Store subdomain: 3-20 chars, a-z 0-9 and inner hyphens, not reserved. */
export const StoreSlugInput = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Subdomain is required")
  .min(3, "Subdomain must be at least 3 characters")
  .max(20, "Subdomain must be at most 20 characters")
  .regex(SLUG_REGEX, "Use a-z, 0-9 and hyphens (not at the start or end)")
  .refine((v) => !RESERVED_SLUGS.includes(v), "This subdomain is reserved");
export const HexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #2563eb");
export const OptionalUrl = z
  .union([z.literal(""), z.string().trim().url().max(500).refine((u) => /^https?:\/\//i.test(u), "Must be http(s)")])
  .optional();
export const OtpCode = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code");
export const Id = z.string().trim().min(1).max(64);

// ───────────────────────── Inputs ─────────────────────────
export const CreateOrderInput = z.object({
  productId: Id,
  playerId: z.string().trim().max(40).optional(),
  zoneId: z.string().trim().max(10).optional(),
  server: z.string().trim().max(20).optional(),
});
export type CreateOrderInput = z.infer<typeof CreateOrderInput>;

export const LoginInput = z.object({ email: Email, password: z.string().min(1).max(128) });
export type LoginInput = z.infer<typeof LoginInput>;

/** Customer email signup (web) → startEmailSignup(CUSTOMER_SIGNUP). */
export const CustomerSignupInput = z.object({ name: Name, email: Email, password: Password });
export type CustomerSignupInput = z.infer<typeof CustomerSignupInput>;

/** Reseller email signup (web) → startEmailSignup(RESELLER_SIGNUP, extra = {phone, storeName, slug}). */
export const ResellerSignupInput = z.object({
  name: PersonName, email: Email, password: Password, phone: Phone, storeName: StoreName, slug: StoreSlugInput,
});
export type ResellerSignupInput = z.infer<typeof ResellerSignupInput>;

/** Google path: name/email come from the verified Google profile cookie, never the body. */
export const ResellerGoogleCompleteInput = z.object({ phone: Phone, storeName: StoreName, slug: StoreSlugInput });
export type ResellerGoogleCompleteInput = z.infer<typeof ResellerGoogleCompleteInput>;

/** Server-side input to registerReseller (already-verified email). */
export type ResellerRegisterInput = {
  name: string;
  email: string;
  phone: string;
  storeName: string;
  slug: string;
  /** bcrypt hash (email path). Absent on the Google path. */
  passwordHash?: string;
};

export const StartEmailSignupInput = z.object({
  purpose: z.enum(["CUSTOMER_SIGNUP", "RESELLER_SIGNUP"]),
  storeId: z.string().optional(),
  name: Name,
  email: Email,
  password: Password,
  extra: z.record(z.string(), z.string().max(200)).optional(),
});
export type StartEmailSignupInput = z.infer<typeof StartEmailSignupInput>;

export const VerifyOtpInput = z.object({ otpId: Id, code: OtpCode });
export const ResendOtpInput = z.object({ otpId: Id });
export const ForgotPasswordInput = z.object({ email: Email });
export const ResetPasswordInput = z.object({ otpId: Id, code: OtpCode, newPassword: Password });
export const SetPasswordInput = z.object({ password: Password });

export const SaveGameIdsInput = z.object({
  playerId: z.string().trim().max(40).optional(),
  zoneId: z.string().trim().max(10).optional(),
  server: z.string().trim().max(20).optional(),
});

export const BrandingInput = z.object({
  name: StoreName.optional(),
  logoUrl: OptionalUrl,
  primaryColor: HexColor.optional(),
  welcomeText: z.string().trim().max(300).optional(),
});
export type BrandingInput = z.infer<typeof BrandingInput>;

export const NotifySettingInput = z.object({ notifyEachSale: z.boolean() });

export const SetPricesInput = z.object({
  rows: z.array(z.object({ productId: Id, price: MoneyString })).min(1).max(500),
});
export type SetPricesInput = z.infer<typeof SetPricesInput>;

export const WithdrawalInput = z.object({
  amount: MoneyString,
  method: z.enum(WITHDRAWAL_METHODS),
  accountInfo: z.string().trim().min(3).max(200),
});
export type WithdrawalInput = z.infer<typeof WithdrawalInput>;

export const StoreCloseInput = z.object({
  method: z.enum(WITHDRAWAL_METHODS),
  accountInfo: z.string().trim().min(3).max(200),
  confirmSlug: z.string().trim().toLowerCase().max(20),
});
export type StoreCloseInput = z.infer<typeof StoreCloseInput>;

// Create schemas add defaults; Update schemas are built from the BASE shape (no defaults), so a PATCH that sends only
// { name } never resets other fields (zod 4 keeps inner defaults inside .partial()).
const GameBase = z.object({
  slug: SlugInput.regex(/^[a-z0-9-]+$/),
  name: Name,
  imageUrl: OptionalUrl,
  category: z.enum(GAME_CATEGORIES),
  inputPreset: z.enum(INPUT_PRESETS),
  popular: z.boolean(),
  aliases: z.array(z.string().trim().min(1).max(40)).max(20),
  currencyName: z.string().trim().max(40).optional(),
  tagline: z.string().trim().max(60).optional(),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
export const GameInput = GameBase.extend({
  popular: GameBase.shape.popular.default(false),
  aliases: GameBase.shape.aliases.default([]),
  active: GameBase.shape.active.default(true),
  sortOrder: GameBase.shape.sortOrder.default(0),
});
export type GameInput = z.infer<typeof GameInput>;
export const GameUpdateInput = GameBase.partial();
export type GameUpdateInput = z.infer<typeof GameUpdateInput>;

const ProductBase = z.object({
  gameId: Id,
  name: Name,
  basePrice: MoneyString,
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
export const ProductInput = ProductBase.extend({
  active: ProductBase.shape.active.default(true),
  sortOrder: ProductBase.shape.sortOrder.default(0),
});
export type ProductInput = z.infer<typeof ProductInput>;
export const ProductUpdateInput = ProductBase.omit({ gameId: true }).partial();
export type ProductUpdateInput = z.infer<typeof ProductUpdateInput>;

export const SettingsInput = z.object({
  shopName: Name.optional(),
  merchantName: Name.optional(),
  defaultMarkupPercent: z.number().int().min(0).max(100).optional(),
  maxMarkupPercent: z.number().int().min(0).max(200).optional(),
  resellerDeposit: MoneyString.optional(),
  minWithdrawal: MoneyString.optional(),
});
export type SettingsInput = z.infer<typeof SettingsInput>;

/** Banner image: absolute https URL or a local /path (under apps/web/public). Link: local path only. */
export const ImageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((u) => /^https:\/\//i.test(u) || /^\/[A-Za-z0-9/_.-]+$/.test(u), "Use an https:// URL or a /path");
const BannerBase = z.object({
  title: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(160).optional(),
  imageUrl: ImageUrl,
  linkUrl: z.string().trim().max(300).refine((u) => u === "" || (u.startsWith("/") && !u.startsWith("//")), "Use a local path like /game/mlbb").optional(),
  buttonText: z.string().trim().max(30).optional(),
  sortOrder: z.number().int().min(0).max(1000),
  active: z.boolean(),
});
export const BannerInput = BannerBase.extend({
  sortOrder: BannerBase.shape.sortOrder.default(0),
  active: BannerBase.shape.active.default(true),
});
export type BannerInput = z.infer<typeof BannerInput>;
export const BannerUpdateInput = BannerBase.partial();
export type BannerUpdateInput = z.infer<typeof BannerUpdateInput>;

/** Footer contact numbers (§4.12). Empty string clears the value. */
export const ContactInput = z.object({
  contactTelegram: z.string().trim().max(80).optional(),
  contactPhone: z.union([z.literal(""), Phone]).optional(),
});
export type ContactInput = z.infer<typeof ContactInput>;

/** Customer (main store) → reseller self-serve upgrade (§4.13). Name is editable (used for the new reseller User only); email comes from the customer record, never the body. */
export const ResellerUpgradeInput = z.object({
  name: PersonName,
  phone: Phone,
  storeName: StoreName,
  slug: StoreSlugInput,
  /** Required unless the customer account is linked to Google. */
  password: Password.optional(),
});
export type ResellerUpgradeInput = z.infer<typeof ResellerUpgradeInput>;

export const MarkFailedInput = z.object({ reason: z.string().trim().min(2).max(200) });
export const AdminNoteInput = z.object({ note: z.string().trim().max(300).optional() });
export const RejectInput = z.object({ note: z.string().trim().min(2).max(300) });
export const StoreStatusInput = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });

export const OrderListQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  storeSlug: z.string().max(20).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const ChatInput = z.object({ message: z.string().min(1).max(1000) });

/** Chat API response shapes (client-safe mirrors of @shop/ai ChatResult/DecideResult, which client code may not import). */
export type AiChatResponse = {
  reply: string;
  pendingActions: { id: string; summary: string }[];
  quickReplies: { label: string; action: string }[];
};
export type AiDecisionResponse = {
  ok: boolean;
  message: string;
  attachments?: { qrDataUrl?: string; payUrl?: string; orderCode?: string; paymentId?: string; expiresAt?: string; amount?: string };
};
export const ActionDecisionInput = z.object({ decision: z.enum(["approve", "reject"]) });
