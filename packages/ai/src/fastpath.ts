/**
 * Fast path (§8 step 4): keyword answers without the model, in English or Khmer.
 * First match wins. Any core error returns null (the harness falls through to the model),
 * except an unknown order code, which gets a "not found" reply.
 * Scope (storeId / actorId) always comes from ctx; customers only ever see their own orders.
 */
import { getOrderForCustomer, getSettings, getWallet, isAppError, listCustomerOrders, listResellers, listWithdrawals, salesSummary, type CatalogGame, type OrderStatusName, type OrderView } from "@shop/core";
import type { Lang, QuickReply, ToolCtx } from "./types";
import { t } from "./lang";
import { cached, cachedCatalog, cachedGameByText } from "./cache";

export type FastPathResult = { name: string; reply: string; quickReplies: QuickReply[] };

const MAX_PACKAGE_LINES = 8;
const MAX_LABEL = 40;

// ───────────────────────── matching helpers ─────────────────────────

/** Whole-word-ish match for Latin keywords (multi-word phrases allowed). */
function hasWord(text: string, words: string[]): boolean {
  return words.some((w) => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text);
  });
}

/** Substring match for Khmer keywords (Khmer has no spaces between words). */
function hasKhmer(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

function matches(text: string, en: string[], km: string[]): boolean {
  return hasWord(text, en) || hasKhmer(text, km);
}

const ORDER_CODE = /(^|[^A-Za-z0-9])(ORD-[A-Za-z0-9]{6})($|[^A-Za-z0-9])/i;

const KW = {
  refund: { en: ["refund", "refunds", "refunded", "failed", "fail", "money back"], km: ["សងប្រាក់", "សងលុយ", "បរាជ័យ", "បង្វិលប្រាក់"] },
  price: { en: ["price", "prices", "how much", "cost", "costs"], km: ["តម្លៃ", "ថ្លៃ"] },
  pay: { en: ["how to pay", "how do i pay", "how can i pay", "pay", "payment", "khqr", "qr"], km: ["បង់", "ទូទាត់"] },
  orders: { en: ["my orders", "my order", "orders", "order history"], km: ["ការបញ្ជាទិញ", "ការកម្ម៉ង់", "កម្ម៉ង់"] },
  hello: { en: ["hi", "hello", "hey", "menu", "start"], km: ["សួស្តី", "ជម្រាបសួរ", "ម៉ឺនុយ"] },
  staffHello: { en: ["hi", "hello", "hey", "menu", "help"], km: ["សួស្តី", "ជម្រាបសួរ", "ម៉ឺនុយ", "ជំនួយ"] },
  today: { en: ["today", "sales", "today's sales", "todays sales"], km: ["ថ្ងៃនេះ", "ការលក់"] },
  otherRange: { en: ["week", "weekly", "month", "monthly", "7d", "30d", "7 days", "30 days", "yesterday"], km: ["សប្តាហ៍", "ខែ", "ម្សិលមិញ"] },
  wallet: { en: ["wallet", "balance", "balances", "earnings"], km: ["កាបូប", "សមតុល្យ", "ប្រាក់ចំណេញ"] },
};

// ───────────────────────── formatting helpers ─────────────────────────

/** Greetings only count when the message is short ("hi", "hello there"), not "hi, how do I top up ...". */
function isShort(text: string): boolean {
  return text.length <= 30 && text.split(" ").length <= 4;
}

/** Staff keyword shortcuts only for short queries ("today", "today's sales", "my wallet"), not full questions. */
function isShortQuery(text: string): boolean {
  return text.length <= 40 && text.split(" ").length <= 6;
}

/** "1 order" / "3 orders". */
function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function label(text: string): string {
  const s = text.trim().replace(/\s+/g, " ");
  return s.length <= MAX_LABEL ? s : `${s.slice(0, MAX_LABEL - 3).trimEnd()}...`;
}

const STATUS_LABELS: Record<OrderStatusName, { en: string; km: string }> = {
  PENDING_PAYMENT: { en: "Waiting for payment", km: "កំពុងរង់ចាំការបង់ប្រាក់" },
  PAID: { en: "Paid, delivering", km: "បានបង់ប្រាក់ កំពុងបញ្ចូល" },
  PROCESSING: { en: "Delivering", km: "កំពុងបញ្ចូល" },
  DELIVERED: { en: "Delivered", km: "បានបញ្ចូលរួចរាល់" },
  FAILED: { en: "Failed (refund in progress)", km: "បរាជ័យ (កំពុងសងប្រាក់)" },
  REFUNDED: { en: "Refunded", km: "បានសងប្រាក់វិញ" },
  EXPIRED: { en: "Expired", km: "ផុតកំណត់" },
  CANCELLED: { en: "Cancelled", km: "បានបោះបង់" },
};

function statusText(lang: Lang, s: OrderStatusName): string {
  const l = STATUS_LABELS[s];
  return l ? t(lang, l.en, l.km) : s;
}

function orderLine(lang: Lang, o: OrderView): string {
  return `${o.code} · ${o.productName} · $${o.sellPrice} · ${statusText(lang, o.status)}`;
}

/** Customer menu chips (max 3) or staff ask: chips. */
export function menuReplies(ctx: ToolCtx): QuickReply[] {
  const lang = ctx.lang;
  if (ctx.actorType === "CUSTOMER") {
    return [
      { label: t(lang, "Games", "ហ្គេម"), action: "menu:games" },
      { label: t(lang, "My orders", "ការបញ្ជាទិញរបស់ខ្ញុំ"), action: "menu:orders" },
      { label: t(lang, "Help", "ជំនួយ"), action: "menu:help" },
    ];
  }
  const today = t(lang, "Today's sales", "ការលក់ថ្ងៃនេះ");
  const chips: QuickReply[] = [{ label: today, action: `ask:${today}` }];
  if (ctx.actorType === "RESELLER") {
    const wallet = t(lang, "Wallet", "កាបូប");
    chips.push({ label: wallet, action: `ask:${wallet}` });
  }
  const top = t(lang, "Top products this week", "ផលិតផលលក់ដាច់សប្តាហ៍នេះ");
  chips.push({ label: label(top), action: `ask:${top}` });
  return chips.slice(0, 3);
}

/** Run a core call; any error → null (fall through to the model). */
async function safe<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

// ───────────────────────── customer branches ─────────────────────────

async function orderByCode(ctx: ToolCtx, code: string): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  try {
    const o = await getOrderForCustomer(ctx.actorId, code);
    const lines = [
      t(lang, `Order ${o.code}`, `ការបញ្ជាទិញ ${o.code}`),
      `${o.productName} · $${o.sellPrice}`,
      t(lang, `Status: ${statusText(lang, o.status)}`, `ស្ថានភាព៖ ${statusText(lang, o.status)}`),
    ];
    if (o.playerDisplay) lines.push(t(lang, `Player: ${o.playerDisplay}`, `អ្នកលេង៖ ${o.playerDisplay}`));
    if (o.status === "FAILED" && o.failReason) lines.push(t(lang, `Reason: ${o.failReason}`, `មូលហេតុ៖ ${o.failReason}`));
    if (o.status === "DELIVERED") lines.push(t(lang, "Open My orders to see the details.", "សូមបើក ការបញ្ជាទិញរបស់ខ្ញុំ ដើម្បីមើលព័ត៌មានលម្អិត។"));
    const quickReplies: QuickReply[] = [];
    if (o.status === "PENDING_PAYMENT") quickReplies.push({ label: t(lang, "How to pay", "របៀបបង់ប្រាក់"), action: "menu:pay" });
    if (o.status === "FAILED") quickReplies.push({ label: t(lang, "Refund info", "ព័ត៌មានសងប្រាក់"), action: "menu:refund" });
    quickReplies.push({ label: t(lang, "My orders", "ការបញ្ជាទិញរបស់ខ្ញុំ"), action: "menu:orders" });
    quickReplies.push({ label: t(lang, "Help", "ជំនួយ"), action: "menu:help" });
    return { name: "order_code", reply: lines.join("\n"), quickReplies: quickReplies.slice(0, 3) };
  } catch (e) {
    if (isAppError(e) && e.code === "NOT_FOUND") {
      return {
        name: "order_code",
        reply: t(
          lang,
          `I could not find order ${code} in your orders. Please check the code, or open My orders.`,
          `រកមិនឃើញការបញ្ជាទិញ ${code} ក្នុងបញ្ជីរបស់អ្នកទេ។ សូមពិនិត្យលេខកូដម្តងទៀត ឬបើក ការបញ្ជាទិញរបស់ខ្ញុំ។`,
        ),
        quickReplies: [
          { label: t(lang, "My orders", "ការបញ្ជាទិញរបស់ខ្ញុំ"), action: "menu:orders" },
          { label: t(lang, "Help", "ជំនួយ"), action: "menu:help" },
        ],
      };
    }
    return null;
  }
}

function refundReply(ctx: ToolCtx): FastPathResult {
  const lang = ctx.lang;
  const reply = t(
    lang,
    `If a top-up fails, your order is marked Failed and ${ctx.storeName} refunds you; the order then shows Refunded. ` +
      "You do not need to pay again. Send your order code (ORD-XXXXXX) to check its status, or ask for help.",
    `ប្រសិនបើការបញ្ចូលបរាជ័យ ការបញ្ជាទិញរបស់អ្នកនឹងបង្ហាញថា បរាជ័យ ហើយ ${ctx.storeName} នឹងសងប្រាក់ជូនអ្នកវិញ បន្ទាប់មកវានឹងបង្ហាញថា បានសងប្រាក់វិញ។ ` +
      "អ្នកមិនចាំបាច់បង់ប្រាក់ម្តងទៀតទេ។ សូមផ្ញើលេខកូដការបញ្ជាទិញ (ORD-XXXXXX) ដើម្បីពិនិត្យស្ថានភាព ឬសុំជំនួយ។",
  );
  return {
    name: "refund",
    reply,
    quickReplies: [
      { label: t(lang, "Get help", "សុំជំនួយ"), action: "menu:help" },
      { label: t(lang, "My orders", "ការបញ្ជាទិញរបស់ខ្ញុំ"), action: "menu:orders" },
    ],
  };
}

function packageReply(ctx: ToolCtx, game: CatalogGame): FastPathResult {
  const lang = ctx.lang;
  const pkgs = game.packages.slice(0, MAX_PACKAGE_LINES);
  const lines = [t(lang, `${game.name} prices:`, `តម្លៃ ${game.name}៖`), ...pkgs.map((p) => `${p.name} — $${p.price}`)];
  if (game.packages.length > MAX_PACKAGE_LINES) {
    lines.push(t(lang, `...and ${game.packages.length - MAX_PACKAGE_LINES} more on the game page.`, `...និងកញ្ចប់ផ្សេងទៀតនៅលើទំព័រហ្គេម។`));
  }
  const quickReplies = pkgs.slice(0, 3).map((p) => ({ label: label(t(lang, `Buy ${p.name}`, `ទិញ ${p.name}`)), action: `buy:${p.id}` }));
  return { name: "price", reply: lines.join("\n"), quickReplies };
}

async function priceReply(ctx: ToolCtx, text: string): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  const game = await cachedGameByText(ctx.storeId, text);
  if (game && game.packages.length > 0) return packageReply(ctx, game);
  const catalog = await cachedCatalog(ctx.storeId);
  if (catalog.length === 0) return null;
  const picks = [...catalog.filter((g) => g.popular), ...catalog.filter((g) => !g.popular)].slice(0, 3);
  return {
    name: "price_pick_game",
    reply: t(lang, "Which game do you want prices for?", "តើអ្នកចង់ដឹងតម្លៃហ្គេមមួយណា?"),
    quickReplies: picks.map((g) => ({
      label: label(g.name),
      action: `ask:${t(lang, "price", "តម្លៃ")} ${g.name}`.slice(0, 84),
    })),
  };
}

function payReply(ctx: ToolCtx): FastPathResult {
  const lang = ctx.lang;
  const reply = t(
    lang,
    "How to pay:\n1. Choose a game and package, then enter your player details.\n2. Tap Buy: you get a KHQR code (valid for a few minutes).\n" +
      "3. Scan it with your banking app and pay.\n4. Your top-up is delivered after payment is confirmed.\n" +
      "Note: this is a demo store, so the KHQR payment is a demo, not a real bank payment.",
    "របៀបបង់ប្រាក់៖\n១. ជ្រើសរើសហ្គេម និងកញ្ចប់ រួចបញ្ចូលព័ត៌មានអ្នកលេង។\n២. ចុច ទិញ៖ អ្នកនឹងទទួលបានកូដ KHQR (មានសុពលភាពប៉ុន្មាននាទី)។\n" +
      "៣. ស្កេនវាជាមួយកម្មវិធីធនាគាររបស់អ្នក ហើយបង់ប្រាក់។\n៤. ការបញ្ចូលនឹងធ្វើឡើងបន្ទាប់ពីការបង់ប្រាក់ត្រូវបានបញ្ជាក់។\n" +
      "ចំណាំ៖ នេះជាហាងសាកល្បង ដូច្នេះការបង់ប្រាក់ KHQR គឺជាការសាកល្បង មិនមែនការបង់ប្រាក់ពិតប្រាកដទេ។",
  );
  return {
    name: "pay",
    reply,
    quickReplies: [
      { label: t(lang, "Games", "ហ្គេម"), action: "menu:games" },
      { label: t(lang, "My orders", "ការបញ្ជាទិញរបស់ខ្ញុំ"), action: "menu:orders" },
      { label: t(lang, "Help", "ជំនួយ"), action: "menu:help" },
    ],
  };
}

async function myOrdersReply(ctx: ToolCtx): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  const orders = await listCustomerOrders(ctx.actorId, 5);
  const reply =
    orders.length === 0
      ? t(lang, "You have no orders yet.", "អ្នកមិនទាន់មានការបញ្ជាទិញនៅឡើយទេ។")
      : [t(lang, "Your last orders:", "ការបញ្ជាទិញចុងក្រោយរបស់អ្នក៖"), ...orders.map((o) => orderLine(lang, o))].join("\n");
  const quickReplies: QuickReply[] = [{ label: t(lang, "All my orders", "ការបញ្ជាទិញទាំងអស់"), action: "menu:orders" }];
  if (orders.length === 0) quickReplies.push({ label: t(lang, "Games", "ហ្គេម"), action: "menu:games" });
  return { name: "my_orders", reply, quickReplies };
}

function welcomeReply(ctx: ToolCtx): FastPathResult {
  const lang = ctx.lang;
  return {
    name: "hello",
    reply: t(
      lang,
      `Hi! Welcome to ${ctx.storeName}. Ask me for game prices (e.g. "price ml"), how to pay, or send an order code to check it.`,
      `សួស្តី! សូមស្វាគមន៍មកកាន់ ${ctx.storeName}។ អ្នកអាចសួរតម្លៃហ្គេម (ឧ. "តម្លៃ ml") របៀបបង់ប្រាក់ ឬផ្ញើលេខកូដការបញ្ជាទិញដើម្បីពិនិត្យ។`,
    ),
    quickReplies: menuReplies(ctx),
  };
}

async function customerFastPath(ctx: ToolCtx, raw: string, text: string): Promise<FastPathResult | null> {
  const code = ORDER_CODE.exec(raw);
  if (code?.[2]) return orderByCode(ctx, code[2].toUpperCase());
  if (matches(text, KW.refund.en, KW.refund.km)) return refundReply(ctx);
  if (matches(text, KW.price.en, KW.price.km)) return safe(() => priceReply(ctx, text));
  if (matches(text, KW.pay.en, KW.pay.km)) return payReply(ctx);
  if (matches(text, KW.orders.en, KW.orders.km)) return safe(() => myOrdersReply(ctx));
  if (isShort(text) && matches(text, KW.hello.en, KW.hello.km)) return welcomeReply(ctx);
  return null;
}

// ───────────────────────── staff branches ─────────────────────────

async function todayReply(ctx: ToolCtx): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  const scope = ctx.actorType === "ADMIN" ? {} : { storeId: ctx.storeId };
  const key = ctx.actorType === "ADMIN" ? "sales:all:today" : `sales:${ctx.storeId}:today`;
  const s = await cached(key, () => salesSummary(scope, "today"), 30_000);
  const where = ctx.actorType === "ADMIN" ? t(lang, "all stores", "ហាងទាំងអស់") : ctx.storeName;
  const b = s.byStatus;
  const inProgress = (b.PAID ?? 0) + (b.PROCESSING ?? 0);
  const reply = t(
    lang,
    `Today (${where}): ${plural(s.orders, "order")} · revenue $${s.revenue} · profit $${s.profit}\n` +
      `Delivered ${b.DELIVERED ?? 0} · awaiting payment ${b.PENDING_PAYMENT ?? 0} · delivering ${inProgress} · failed ${b.FAILED ?? 0} · refunded ${b.REFUNDED ?? 0}`,
    `ថ្ងៃនេះ (${where})៖ ការបញ្ជាទិញ ${s.orders} · ចំណូល $${s.revenue} · ប្រាក់ចំណេញ $${s.profit}\n` +
      `បានបញ្ចូល ${b.DELIVERED ?? 0} · រង់ចាំការបង់ប្រាក់ ${b.PENDING_PAYMENT ?? 0} · កំពុងបញ្ចូល ${inProgress} · បរាជ័យ ${b.FAILED ?? 0} · បានសងប្រាក់ ${b.REFUNDED ?? 0}`,
  );
  return { name: "sales_today", reply, quickReplies: menuReplies(ctx).filter((q) => !q.action.includes(t(lang, "Today's sales", "ការលក់ថ្ងៃនេះ"))) };
}

async function walletReply(ctx: ToolCtx): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  const [w, settings] = await Promise.all([getWallet(ctx.storeId), getSettings()]);
  const reply = t(
    lang,
    `Wallet (deposit): $${w.depositBalance}\nEarnings (withdrawable, min $${settings.minWithdrawal}): $${w.earningsBalance}\nWithdrawals are requested on the Wallet page.`,
    `កាបូប (ប្រាក់កក់)៖ $${w.depositBalance}\nប្រាក់ចំណេញ (អាចដកបាន អប្បបរមា $${settings.minWithdrawal})៖ $${w.earningsBalance}\nការដកប្រាក់ធ្វើនៅទំព័រ កាបូប។`,
  );
  return { name: "wallet", reply, quickReplies: menuReplies(ctx).filter((q) => q.label !== t(lang, "Wallet", "កាបូប")) };
}

/** Admin "wallet": reseller balances overview + pending withdrawals (read-only; money moves only in the admin UI). */
async function adminWalletReply(ctx: ToolCtx): Promise<FastPathResult | null> {
  const lang = ctx.lang;
  const [resellers, pending] = await Promise.all([listResellers(), listWithdrawals({ status: "PENDING" })]);
  const lines = resellers.slice(0, 5).map((r) => `${r.storeName} (${r.slug}): deposit $${r.depositBalance} · earnings $${r.earningsBalance}`);
  const head = t(lang, `Reseller wallets (${plural(resellers.length, "store")}):`, `កាបូបអ្នកលក់បន្ត (${resellers.length} ហាង)៖`);
  const more = resellers.length > 5 ? [t(lang, `...and ${resellers.length - 5} more on the Resellers page.`, `...និងហាងផ្សេងទៀតនៅទំព័រ អ្នកលក់បន្ត។`)] : [];
  const tail = t(
    lang,
    `Pending withdrawals: ${pending.length}${pending.length > 0 ? " (pay or reject them on the Withdrawals page)" : ""}`,
    `សំណើដកប្រាក់កំពុងរង់ចាំ៖ ${pending.length}`,
  );
  const reply = [head, ...lines, ...more, tail].join("\n");
  const ask = t(lang, "Pending withdrawals", "សំណើដកប្រាក់កំពុងរង់ចាំ");
  return { name: "admin_wallet", reply, quickReplies: [{ label: ask, action: `ask:${ask}` }, ...menuReplies(ctx)].slice(0, 3) };
}

function staffHelpReply(ctx: ToolCtx): FastPathResult {
  const lang = ctx.lang;
  const reply =
    ctx.actorType === "ADMIN"
      ? t(
          lang,
          "Hi! Ask me about sales, top products, orders, resellers or withdrawals. Changes (prices, products, store status, broadcasts) need your approval.",
          "សួស្តី! សួរខ្ញុំអំពីការលក់ ផលិតផលលក់ដាច់ ការបញ្ជាទិញ អ្នកលក់បន្ត ឬការដកប្រាក់។ ការផ្លាស់ប្តូរ (តម្លៃ ផលិតផល ស្ថានភាពហាង ការផ្សាយ) ត្រូវការការអនុម័តពីអ្នក។",
        )
      : t(
          lang,
          `Hi! Ask me about ${ctx.storeName}: sales, top products, orders, wallet or your prices. Changes (prices, branding, broadcasts) need your approval.`,
          `សួស្តី! សួរខ្ញុំអំពី ${ctx.storeName}៖ ការលក់ ផលិតផលលក់ដាច់ ការបញ្ជាទិញ កាបូប ឬតម្លៃរបស់អ្នក។ ការផ្លាស់ប្តូរ (តម្លៃ ម៉ាក ការផ្សាយ) ត្រូវការការអនុម័តពីអ្នក។`,
        );
  return { name: "staff_help", reply, quickReplies: menuReplies(ctx) };
}

async function staffFastPath(ctx: ToolCtx, text: string): Promise<FastPathResult | null> {
  const short = isShortQuery(text);
  if (short && matches(text, KW.today.en, KW.today.km) && !matches(text, KW.otherRange.en, KW.otherRange.km)) {
    return safe(() => todayReply(ctx));
  }
  if (short && matches(text, KW.wallet.en, KW.wallet.km)) {
    return ctx.actorType === "RESELLER" ? safe(() => walletReply(ctx)) : safe(() => adminWalletReply(ctx));
  }
  if (isShort(text) && matches(text, KW.staffHello.en, KW.staffHello.km)) return staffHelpReply(ctx);
  return null;
}

// ───────────────────────── entry ─────────────────────────

/** Keyword answer without the model, or null to continue with the model / fallback. */
export async function runFastPath(ctx: ToolCtx, text: string): Promise<FastPathResult | null> {
  const raw = text.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
  try {
    return ctx.actorType === "CUSTOMER" ? await customerFastPath(ctx, raw, lower) : await staffFastPath(ctx, lower);
  } catch {
    return null;
  }
}
