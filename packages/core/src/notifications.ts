import { z } from "zod";
import { prisma } from "@shop/db";
import { renderEmail } from "./emails";
import { adminNotifyEmail } from "./env";
import { AppError } from "./errors";
import type { DbClient } from "./internal-types";
import { sendMail } from "./mail";
import { EMAIL_DATA_KEYS, EMAIL_TYPES, type EmailType } from "./types";

export type NotifyInput = { target: "ADMIN" | "STORE_OWNER" | "CUSTOMER"; type: EmailType; storeId?: string; customerId?: string; data: Record<string, string> };

const DEFAULT_SHOP_NAME = "TopUp KH";
const MAX_BATCH = 20;
const MAX_ATTEMPTS = 5;
const MAX_BROADCAST = 200;

const NotifySchema = z.object({
  target: z.enum(["ADMIN", "STORE_OWNER", "CUSTOMER"]),
  type: z.enum(EMAIL_TYPES),
  storeId: z.string().trim().min(1).max(64).optional(),
  customerId: z.string().trim().min(1).max(64).optional(),
  data: z.record(z.string(), z.string().max(5000)),
});

const BroadcastSchema = z.object({
  storeId: z.string().trim().min(1).max(64),
  subject: z.string().trim().min(2, "Subject is too short").max(120, "Subject is too long"),
  text: z.string().trim().min(2, "Message is too short").max(2000, "Message is too long"),
});

type StoreInfo = { id: string; slug: string; name: string; isMain: boolean; owner: { email: string } | null };

async function shopName(db: DbClient): Promise<string> {
  const s = await db.settings.findUnique({ where: { id: 1 }, select: { shopName: true } });
  return s?.shopName?.trim() || DEFAULT_SHOP_NAME;
}

async function loadStore(db: DbClient, storeId: string | undefined): Promise<StoreInfo | null> {
  if (!storeId) return null;
  return db.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true, name: true, isMain: true, owner: { select: { email: true } } },
  });
}

/** Keep only the documented keys for the type; missing keys become "". */
function pickData(type: EmailType, data: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of EMAIL_DATA_KEYS[type]) out[key] = data[key] ?? "";
  return out;
}

/** Resolve recipient + white-label sender, render template, insert Notification (use `tx` inside business transactions). Skip when no email.
 *  `data` keys per type = EMAIL_DATA_KEYS (types.ts). HELP_REQUEST goes to ADMIN (main store) or STORE_OWNER (reseller store). */
export async function notify(n: NotifyInput, tx?: DbClient): Promise<void> {
  const parsed = NotifySchema.safeParse(n);
  if (!parsed.success) throw new AppError("VALIDATION", "Invalid notification");
  const input = parsed.data;
  const db: DbClient = tx ?? prisma;

  const store = await loadStore(db, input.storeId);
  if (input.storeId && !store) return;

  let target = input.target;
  if (input.type === "HELP_REQUEST") target = store && !store.isMain ? "STORE_OWNER" : "ADMIN";

  let toEmail: string | null = null;
  if (target === "ADMIN") {
    toEmail = adminNotifyEmail();
  } else if (target === "STORE_OWNER") {
    toEmail = store && !store.isMain ? (store.owner?.email ?? null) : null;
  } else {
    if (!input.customerId) return;
    const customer = await db.customer.findUnique({ where: { id: input.customerId }, select: { email: true, storeId: true } });
    if (!customer) return;
    if (input.storeId && customer.storeId !== input.storeId) return;
    toEmail = customer.email;
  }
  if (!toEmail) return;

  // White-label: customer emails of a reseller store carry the store name; everything else the shop name.
  const fromName = target === "CUSTOMER" && store && !store.isMain ? store.name : await shopName(db);
  const rendered = renderEmail(input.type, { brand: fromName, data: pickData(input.type, input.data) });

  await db.notification.create({
    data: {
      target,
      storeId: store?.id ?? null,
      toEmail,
      fromName,
      type: input.type,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      payload: { customerId: input.customerId ?? null },
    },
  });
}

/** One BROADCAST per customer of the store with an email (max 200). Returns count. */
export async function enqueueBroadcast(storeId: string, subject: string, text: string): Promise<number> {
  const parsed = BroadcastSchema.safeParse({ storeId, subject, text });
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid broadcast");
  const input = parsed.data;

  const store = await prisma.store.findUnique({ where: { id: input.storeId }, select: { id: true, name: true, isMain: true } });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);

  const fromName = store.isMain ? await shopName(prisma) : store.name;
  const rendered = renderEmail("BROADCAST", { brand: fromName, data: { subject: input.subject, text: input.text } });

  const customers = await prisma.customer.findMany({
    where: { storeId: store.id, email: { not: null } },
    select: { id: true, email: true },
    orderBy: { createdAt: "asc" },
    take: MAX_BROADCAST,
  });
  const rows = customers
    .filter((c): c is { id: string; email: string } => !!c.email)
    .map((c) => ({
      target: "CUSTOMER" as const,
      storeId: store.id,
      toEmail: c.email,
      fromName,
      type: "BROADCAST",
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      payload: { customerId: c.id },
    }));
  if (rows.length === 0) return 0;
  const res = await prisma.notification.createMany({ data: rows });
  return res.count;
}

/** Worker: claim (FOR UPDATE SKIP LOCKED) ≤ limit unsent rows with attempts < 5, send, set sentAt. */
export async function sendPendingEmails(limit?: number): Promise<number> {
  const take = Math.max(1, Math.min(MAX_BATCH, Math.floor(limit ?? MAX_BATCH)));

  // Claim: lock unsent rows, bump attempts inside the same tx so a crash mid-send never loops forever.
  const claimed = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "Notification"
      WHERE "sentAt" IS NULL AND attempts < ${MAX_ATTEMPTS}
      ORDER BY "createdAt"
      LIMIT ${take}
      FOR UPDATE SKIP LOCKED`;
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    await tx.notification.updateMany({ where: { id: { in: ids } }, data: { attempts: { increment: 1 } } });
    return tx.notification.findMany({
      where: { id: { in: ids } },
      select: { id: true, type: true, toEmail: true, fromName: true, subject: true, text: true, html: true },
      orderBy: { createdAt: "asc" },
    });
  });

  let sent = 0;
  for (const row of claimed) {
    try {
      await sendMail(row.toEmail, row.subject, row.text, row.html ?? "", row.fromName);
      await prisma.notification.update({ where: { id: row.id }, data: { sentAt: new Date() } });
      sent++;
    } catch (e) {
      const reason = e instanceof Error ? e.name : "Error";
      console.error(`[email] send failed id=${row.id} type=${row.type} (${reason})`);
    }
  }
  return sent;
}
