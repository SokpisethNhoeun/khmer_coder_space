import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import { hashPassword, verifyPassword } from "./crypto";
import { AppError } from "./errors";
import { maskEmail, toCustomerDTO } from "./internal";
import { Id, Password, SaveGameIdsInput } from "./types";
import type { AccountView, CustomerDTO, SavedIds } from "./types";

// ───────────────────────── Internal helpers ─────────────────────────

/** Constant cost-10 bcrypt hash of a random string, compared when no account/hash exists (equal timing). */
let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword(randomBytes(24).toString("hex")).catch((e: unknown) => {
      dummyHashPromise = null;
      throw e;
    });
  }
  return dummyHashPromise;
}

function invalidLogin(): AppError {
  return new AppError("UNAUTHORIZED", "Invalid email or password", 401);
}

const LoginEmail = z.string().trim().toLowerCase().max(254);
const LoginPassword = z.string().max(200);
const GameSlug = z.string().trim().min(1).max(64);

function parseId(id: string): string {
  const r = Id.safeParse(id);
  if (!r.success) throw new AppError("NOT_FOUND", "Customer not found", 404);
  return r.data;
}

/** Defensive parse of Customer.savedIds JSON → SavedIds (drops anything malformed). */
function parseSavedIds(raw: Prisma.JsonValue | null | undefined): SavedIds {
  const out: SavedIds = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [slug, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const v = value as Record<string, unknown>;
    const entry: { playerId?: string; zoneId?: string; server?: string } = {};
    if (typeof v.playerId === "string" && v.playerId) entry.playerId = v.playerId;
    if (typeof v.zoneId === "string" && v.zoneId) entry.zoneId = v.zoneId;
    if (typeof v.server === "string" && v.server) entry.server = v.server;
    out[slug] = entry;
  }
  return out;
}

// ───────────────────────── Public API ─────────────────────────

/** Store-scoped login; UNAUTHORIZED on any mismatch (dummy-hash timing). */
export async function loginCustomer(storeId: string, email: string, password: string): Promise<CustomerDTO> {
  const emailR = LoginEmail.safeParse(email);
  const pwR = LoginPassword.safeParse(password);
  const sid = Id.safeParse(storeId);
  const normEmail = emailR.success ? emailR.data : "";
  const pw = pwR.success ? pwR.data : "";

  const customer =
    sid.success && normEmail
      ? await prisma.customer.findUnique({ where: { storeId_email: { storeId: sid.data, email: normEmail } } })
      : null;

  const hash = customer?.passwordHash ?? (await dummyHash());
  const ok = await verifyPassword(pw, hash);
  if (!customer || !customer.passwordHash || !ok || !emailR.success || !pwR.success || !sid.success) {
    throw invalidLogin();
  }
  return toCustomerDTO(customer);
}

/** Customer only if it belongs to storeId; else null. */
export async function getCustomer(storeId: string, customerId: string): Promise<CustomerDTO | null> {
  const sid = Id.safeParse(storeId);
  const cid = Id.safeParse(customerId);
  if (!sid.success || !cid.success) return null;
  const customer = await prisma.customer.findFirst({ where: { id: cid.data, storeId: sid.data } });
  return customer ? toCustomerDTO(customer) : null;
}

/** Google-only customers add a password (INVALID_STATE if one exists). */
export async function setCustomerPassword(customerId: string, input: { password: string }): Promise<CustomerDTO> {
  const id = parseId(customerId);
  const parsed = z.object({ password: Password }).safeParse(input);
  if (!parsed.success) {
    throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid password", 400);
  }
  const passwordHash = await hashPassword(parsed.data.password);
  const res = await prisma.customer.updateMany({ where: { id, passwordHash: null }, data: { passwordHash } });
  if (res.count === 0) {
    const exists = await prisma.customer.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new AppError("NOT_FOUND", "Customer not found", 404);
    throw new AppError("INVALID_STATE", "A password is already set", 409);
  }
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) throw new AppError("NOT_FOUND", "Customer not found", 404);
  return toCustomerDTO(customer);
}

/** Account page (masked email). */
export async function getAccount(customerId: string): Promise<AccountView> {
  const id = parseId(customerId);
  const c = await prisma.customer.findUnique({
    where: { id },
    select: { name: true, email: true, passwordHash: true, googleSub: true },
  });
  if (!c) throw new AppError("NOT_FOUND", "Customer not found", 404);
  return { name: c.name, maskedEmail: maskEmail(c.email), hasPassword: !!c.passwordHash, hasGoogle: !!c.googleSub };
}

/** Saved player ids per game slug. */
export async function getSavedIds(customerId: string): Promise<SavedIds> {
  const id = parseId(customerId);
  const c = await prisma.customer.findUnique({ where: { id }, select: { savedIds: true } });
  if (!c) throw new AppError("NOT_FOUND", "Customer not found", 404);
  return parseSavedIds(c.savedIds);
}

/** Remember ids for a game. */
export async function saveGameIds(customerId: string, gameSlug: string, ids: { playerId?: string; zoneId?: string; server?: string }): Promise<void> {
  const id = parseId(customerId);
  const slugR = GameSlug.safeParse(gameSlug);
  if (!slugR.success) throw new AppError("VALIDATION", "Invalid game", 400);
  const idsR = SaveGameIdsInput.safeParse(ids ?? {});
  if (!idsR.success) throw new AppError("VALIDATION", idsR.error.issues[0]?.message ?? "Invalid ids", 400);

  const entry: { playerId?: string; zoneId?: string; server?: string } = {};
  if (idsR.data.playerId) entry.playerId = idsR.data.playerId;
  if (idsR.data.zoneId) entry.zoneId = idsR.data.zoneId;
  if (idsR.data.server) entry.server = idsR.data.server;

  const c = await prisma.customer.findUnique({ where: { id }, select: { savedIds: true } });
  if (!c) throw new AppError("NOT_FOUND", "Customer not found", 404);
  const saved = parseSavedIds(c.savedIds);
  saved[slugR.data] = { ...saved[slugR.data], ...entry };
  await prisma.customer.update({ where: { id }, data: { savedIds: saved as Prisma.InputJsonValue } });
}
