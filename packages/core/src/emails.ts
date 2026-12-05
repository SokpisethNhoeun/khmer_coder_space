import { EMAIL_TYPES, type EmailContext, type EmailType, type RenderedEmail } from "./types";

// ───────────────────────── helpers (private) ─────────────────────────

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape a value for safe interpolation into HTML text or attribute values. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/** Read a data key as a trimmed string ("" when missing). */
function val(ctx: EmailContext, key: string): string {
  const v = ctx.data[key];
  return typeof v === "string" ? v.trim() : "";
}

/** Only http(s) links are rendered as anchors. */
function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

type Block =
  | { kind: "p"; text: string }
  | { kind: "rows"; rows: Array<[string, string]> }
  | { kind: "code"; text: string }
  | { kind: "link"; label: string; url: string };

type EmailSpec = { subject: string; heading: string; blocks: Block[] };

function blockText(b: Block): string {
  switch (b.kind) {
    case "p":
      return b.text;
    case "rows":
      return b.rows.filter(([, v]) => v !== "").map(([k, v]) => `${k}: ${v}`).join("\n");
    case "code":
      return b.text;
    case "link":
      return b.url ? `${b.label}: ${b.url}` : "";
  }
}

function blockHtml(b: Block): string {
  switch (b.kind) {
    case "p":
      return `<p style="margin:0 0 12px">${escapeHtml(b.text).replace(/\n/g, "<br>")}</p>`;
    case "rows": {
      const rows = b.rows
        .filter(([, v]) => v !== "")
        .map(
          ([k, v]) =>
            `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${escapeHtml(k)}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
        )
        .join("");
      return rows ? `<table style="border-collapse:collapse;margin:0 0 12px;font-size:14px">${rows}</table>` : "";
    }
    case "code":
      return `<p style="margin:0 0 12px;font-family:monospace;font-size:20px;letter-spacing:2px"><strong>${escapeHtml(b.text)}</strong></p>`;
    case "link":
      if (!b.url) return "";
      if (!isHttpUrl(b.url)) return `<p style="margin:0 0 12px">${escapeHtml(b.label)}: ${escapeHtml(b.url)}</p>`;
      return `<p style="margin:0 0 12px"><a href="${escapeHtml(b.url)}" style="color:#2563eb">${escapeHtml(b.label)}</a></p>`;
  }
}

/** Build subject "… · {brand}", plain text and minimal HTML from one spec. Every value is escaped in HTML. */
function compose(ctx: EmailContext, spec: EmailSpec): RenderedEmail {
  const brand = ctx.brand.trim() || "Shop";
  const subject = `${spec.subject} · ${brand}`.replace(/[\r\n]+/g, " ");
  const textParts = [spec.heading, ...spec.blocks.map(blockText)].filter((s) => s !== "");
  const text = `${textParts.join("\n\n")}\n\n— ${brand}\n`;
  const html =
    `<!doctype html><html><body style="margin:0;padding:24px;background:#f9fafb;font-family:Arial,Helvetica,sans-serif;color:#111827">` +
    `<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:24px">` +
    `<p style="margin:0 0 16px;font-size:13px;color:#6b7280">${escapeHtml(brand)}</p>` +
    `<h1 style="margin:0 0 16px;font-size:18px">${escapeHtml(spec.heading)}</h1>` +
    spec.blocks.map(blockHtml).join("") +
    `</div></body></html>`;
  return { subject, text, html };
}

const money = (amount: string): string => (amount ? `$${amount}` : "");

// ───────────────────────── templates ─────────────────────────

const TEMPLATES: Record<EmailType, (ctx: EmailContext) => RenderedEmail> = {
  OTP_CODE: (ctx) =>
    compose(ctx, {
      subject: "Your verification code",
      heading: "Your verification code",
      blocks: [
        { kind: "code", text: val(ctx, "code") },
        { kind: "p", text: "This code expires in 10 minutes. If you did not request it, you can ignore this email." },
      ],
    }),

  ORDER_PAID: (ctx) =>
    compose(ctx, {
      subject: `Payment received ${val(ctx, "orderCode")}`,
      heading: "Payment received",
      blocks: [
        { kind: "rows", rows: [["Order", val(ctx, "orderCode")], ["Package", val(ctx, "productName")], ["Amount", money(val(ctx, "amount"))]] },
        { kind: "p", text: "We are delivering your order now. You will get another email when it is done." },
      ],
    }),

  ORDER_DELIVERED: (ctx) => {
    const voucher = val(ctx, "deliveryCode");
    const blocks: Block[] = [
      {
        kind: "rows",
        rows: [["Order", val(ctx, "orderCode")], ["Package", val(ctx, "productName")], ["Player", voucher ? "" : val(ctx, "playerDisplay")]],
      },
    ];
    if (voucher) blocks.push({ kind: "p", text: "Your voucher code:" }, { kind: "code", text: voucher });
    blocks.push({ kind: "link", label: "View my orders", url: val(ctx, "ordersUrl") });
    return compose(ctx, { subject: `Order delivered ${val(ctx, "orderCode")}`, heading: "Your order has been delivered", blocks });
  },

  ORDER_FAILED: (ctx) =>
    compose(ctx, {
      subject: `Order failed ${val(ctx, "orderCode")}`,
      heading: "We could not complete your order",
      blocks: [
        { kind: "rows", rows: [["Order", val(ctx, "orderCode")], ["Package", val(ctx, "productName")], ["Reason", val(ctx, "reason")]] },
        { kind: "p", text: "Your refund is in progress. Contact us if you have any questions." },
      ],
    }),

  ORDER_FAILED_ADMIN: (ctx) =>
    compose(ctx, {
      subject: `Refund needed ${val(ctx, "orderCode")}`,
      heading: "Refund needed",
      blocks: [
        { kind: "p", text: "A paid order failed and the customer needs a refund." },
        {
          kind: "rows",
          rows: [
            ["Order", val(ctx, "orderCode")],
            ["Package", val(ctx, "productName")],
            ["Amount", money(val(ctx, "amount"))],
            ["Store", val(ctx, "storeSlug")],
            ["Reason", val(ctx, "reason")],
          ],
        },
        { kind: "link", label: "Open orders", url: val(ctx, "adminUrl") },
      ],
    }),

  NEW_RESELLER: (ctx) =>
    compose(ctx, {
      subject: `New reseller ${val(ctx, "storeSlug")}`,
      heading: "New reseller store is live",
      blocks: [
        { kind: "p", text: "A reseller paid the deposit and the store is now active." },
        { kind: "rows", rows: [["Reseller", val(ctx, "resellerName")], ["Store", val(ctx, "storeName")], ["Slug", val(ctx, "storeSlug")]] },
      ],
    }),

  STORE_LIVE: (ctx) =>
    compose(ctx, {
      subject: "Your store is live",
      heading: "Your store is live",
      blocks: [
        { kind: "p", text: "Your deposit was received and your store is now open for customers." },
        { kind: "link", label: "Open your store", url: val(ctx, "storeUrl") },
        { kind: "link", label: "Go to your dashboard", url: val(ctx, "dashboardUrl") },
      ],
    }),

  NEW_SALE: (ctx) =>
    compose(ctx, {
      subject: `+${money(val(ctx, "profit"))} profit ${val(ctx, "orderCode")}`,
      heading: `+${money(val(ctx, "profit"))} profit · ${val(ctx, "orderCode")}`,
      blocks: [{ kind: "rows", rows: [["Order", val(ctx, "orderCode")], ["Profit", money(val(ctx, "profit"))], ["Earnings balance", money(val(ctx, "earningsBalance"))]] }],
    }),

  WITHDRAWAL_REQUESTED: (ctx) =>
    compose(ctx, {
      subject: `Withdrawal requested ${money(val(ctx, "amount"))}`,
      heading: "New withdrawal request",
      blocks: [
        {
          kind: "rows",
          rows: [
            ["Amount", money(val(ctx, "amount"))],
            ["Source", val(ctx, "source")],
            ["Reseller", val(ctx, "resellerName")],
            ["Store", val(ctx, "storeSlug")],
          ],
        },
        { kind: "link", label: "Review withdrawals", url: val(ctx, "adminUrl") },
      ],
    }),

  WITHDRAWAL_PAID: (ctx) =>
    compose(ctx, {
      subject: `Withdrawal paid ${money(val(ctx, "amount"))}`,
      heading: "Your withdrawal has been paid",
      blocks: [{ kind: "rows", rows: [["Amount", money(val(ctx, "amount"))], ["Source", val(ctx, "source")], ["Note", val(ctx, "note")]] }],
    }),

  WITHDRAWAL_REJECTED: (ctx) =>
    compose(ctx, {
      subject: `Withdrawal rejected ${money(val(ctx, "amount"))}`,
      heading: "Your withdrawal was rejected",
      blocks: [
        { kind: "rows", rows: [["Amount", money(val(ctx, "amount"))], ["Source", val(ctx, "source")], ["Note", val(ctx, "note")]] },
        { kind: "p", text: "The amount has been returned to your balance." },
      ],
    }),

  STORE_CLOSED: (ctx) =>
    compose(ctx, {
      subject: "Your store is closed",
      heading: "Your store is closed",
      blocks: [
        { kind: "rows", rows: [["Store", val(ctx, "storeSlug")]] },
        { kind: "p", text: "Your deposit refund has been paid and your store is now closed. Thank you for selling with us." },
      ],
    }),

  BROADCAST: (ctx) =>
    compose(ctx, {
      subject: val(ctx, "subject") || "News",
      heading: val(ctx, "subject") || "News",
      blocks: [{ kind: "p", text: val(ctx, "text") }],
    }),

  HELP_REQUEST: (ctx) =>
    compose(ctx, {
      subject: `Help request ${val(ctx, "storeSlug")}`,
      heading: "A customer asked for help",
      blocks: [
        { kind: "rows", rows: [["Customer", val(ctx, "customerLabel")], ["Store", val(ctx, "storeSlug")]] },
        { kind: "p", text: val(ctx, "message") },
      ],
    }),
};

/** One template per EmailType → { subject, text, html } (HTML-escaped values; subject "… · {brand}"). */
export const EMAIL_TEMPLATES: Record<EmailType, (ctx: EmailContext) => RenderedEmail> = Object.fromEntries(
  EMAIL_TYPES.map((t) => [t, TEMPLATES[t]]),
) as unknown as Record<EmailType, (ctx: EmailContext) => RenderedEmail>;

export function renderEmail(type: EmailType, ctx: EmailContext): RenderedEmail {
  return EMAIL_TEMPLATES[type](ctx);
}

/** Sample data per type (worker preview script). */
export const EMAIL_SAMPLES: Record<EmailType, EmailContext> = {
  OTP_CODE: { brand: "TopUp KH", data: { code: "482913" } },
  ORDER_PAID: { brand: "Dara Games", data: { orderCode: "ORD-7KQ2MX", productName: "MLBB 86 Diamonds", amount: "1.65" } },
  ORDER_DELIVERED: {
    brand: "Dara Games",
    data: {
      orderCode: "ORD-7KQ2MX",
      productName: "MLBB 86 Diamonds",
      playerDisplay: "12345678 (1234)",
      deliveryCode: "",
      ordersUrl: "http://localhost:3000/s/dara/orders",
    },
  },
  ORDER_FAILED: { brand: "Dara Games", data: { orderCode: "ORD-7KQ2MX", productName: "MLBB 86 Diamonds", reason: "Player ID not found" } },
  ORDER_FAILED_ADMIN: {
    brand: "TopUp KH",
    data: {
      orderCode: "ORD-7KQ2MX",
      productName: "MLBB 86 Diamonds",
      amount: "1.65",
      storeSlug: "dara",
      reason: "Player ID not found",
      adminUrl: "http://localhost:3000/admin/orders",
    },
  },
  NEW_RESELLER: { brand: "TopUp KH", data: { resellerName: "Dara Sok", storeSlug: "dara", storeName: "Dara Games" } },
  STORE_LIVE: { brand: "TopUp KH", data: { storeUrl: "http://localhost:3000/s/dara", dashboardUrl: "http://localhost:3000/dashboard" } },
  NEW_SALE: { brand: "TopUp KH", data: { orderCode: "ORD-7KQ2MX", profit: "0.15", earningsBalance: "12.40" } },
  WITHDRAWAL_REQUESTED: {
    brand: "TopUp KH",
    data: { amount: "10.00", source: "EARNINGS", storeSlug: "dara", resellerName: "Dara Sok", adminUrl: "http://localhost:3000/admin/withdrawals" },
  },
  WITHDRAWAL_PAID: { brand: "TopUp KH", data: { amount: "10.00", source: "EARNINGS", note: "Sent via ABA" } },
  WITHDRAWAL_REJECTED: { brand: "TopUp KH", data: { amount: "10.00", source: "EARNINGS", note: "Bank details missing" } },
  STORE_CLOSED: { brand: "TopUp KH", data: { storeSlug: "dara" } },
  BROADCAST: {
    brand: "Dara Games",
    data: { subject: "Weekend sale", text: "All MLBB diamond packages are 5% off this weekend.\nSee you in the store!" },
  },
  HELP_REQUEST: { brand: "Dara Games", data: { customerLabel: "so***@gmail.com", storeSlug: "dara", message: "My order ORD-7KQ2MX has not arrived yet." } },
};
