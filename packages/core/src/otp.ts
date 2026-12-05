import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma, Prisma } from "@shop/db";
import type { EmailOtp } from "@shop/db";
import { hashPassword, randomDigits, randomToken, sha256Hex } from "./crypto";
import { renderEmail } from "./emails";
import { getEnv } from "./env";
import { AppError } from "./errors";
import { addMinutes, addSeconds, isUniqueViolation, toCustomerDTO } from "./internal";
import { sendMail } from "./mail";
import { checkSlug, registerReseller } from "./resellers";
import { getSettings } from "./settings";
import { getStoreById } from "./stores";
import { Email, Id, Name, OtpCode, Password, Phone, SlugInput, StoreName, StoreSlugInput, StartEmailSignupInput as StartEmailSignupSchema } from "./types";
import type { CustomerDTO, StartEmailSignupInput } from "./types";

// ───────────────────────── Constants & helpers (module-private) ─────────────────────────

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_CODES_PER_HOUR = 5;

const SignupExtra = z.object({ phone: Phone, storeName: StoreName, slug: StoreSlugInput });
const SignupPayload = z.object({
  name: z.string(),
  passwordHash: z.string().min(1),
  extra: SignupExtra.optional(),
});
const ResetPayload = z.object({ staff: z.boolean() });

function hashCode(code: string): string {
  return sha256Hex(code + getEnv().JWT_SECRET);
}

/** Timing-safe comparison of two sha256 hex digests. */
function codeMatches(code: string, storedHash: string): boolean {
  const a = Buffer.from(hashCode(code), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

/** Same shape as a Prisma cuid ("c" + 24 lowercase alnum). */
function decoyId(): string {
  return `c${randomToken(12)}`;
}

const invalid = () => new AppError("OTP_INVALID", "Invalid or unknown code", 400);

/** Σ(1 + resendCount) over rows for this email sent within the last hour. */
async function codesSentLastHour(email: string, now: Date): Promise<number> {
  const rows = await prisma.emailOtp.findMany({
    where: { email, lastSentAt: { gt: new Date(now.getTime() - 3_600_000) } },
    select: { resendCount: true },
  });
  return rows.reduce((sum, r) => sum + 1 + r.resendCount, 0);
}

/** From name: reseller store name, or the shop name for the main store / no store (reseller signup, staff). */
async function brandFor(storeId: string | null): Promise<string> {
  if (storeId) {
    const store = await getStoreById(storeId);
    if (!store.isMain) return store.name.replace(/[\r\n]+/g, " ").trim();
  }
  const settings = await getSettings();
  return settings.shopName.replace(/[\r\n]+/g, " ").trim();
}

async function sendCode(email: string, code: string, storeId: string | null): Promise<void> {
  const brand = await brandFor(storeId);
  const mail = renderEmail("OTP_CODE", { brand, data: { code } });
  await sendMail(email, mail.subject, mail.text, mail.html, brand);
}

/** Row must exist and belong to the caller's flow; otherwise OTP_INVALID. */
function rowInScope(row: EmailOtp | null, scope: OtpScope): row is EmailOtp {
  if (!row || row.purpose !== scope.purpose) return false;
  if (scope.purpose === "CUSTOMER_SIGNUP") return !!scope.storeId && row.storeId === scope.storeId;
  if (scope.purpose === "RESELLER_SIGNUP") return row.storeId === null;
  // PASSWORD_RESET
  const p = ResetPayload.safeParse(row.payload);
  if (!p.success) return false;
  if (scope.staff) return p.data.staff && row.storeId === null;
  return !p.data.staff && !!scope.storeId && row.storeId === scope.storeId;
}

/** Not consumed, not expired, attempts left, then a timing-safe code check (wrong → attempts + 1). */
async function checkCode(row: EmailOtp, rawCode: string, now: Date): Promise<void> {
  if (row.consumedAt) throw invalid();
  if (row.expiresAt.getTime() <= now.getTime()) throw new AppError("OTP_EXPIRED", "This code has expired. Request a new one.", 400);
  if (row.attempts >= MAX_ATTEMPTS) throw new AppError("OTP_TOO_MANY", "Too many wrong attempts. Request a new code.", 429);
  const code = OtpCode.safeParse(rawCode);
  const ok = code.success && codeMatches(code.data, row.codeHash);
  if (!ok) {
    await prisma.emailOtp.updateMany({
      where: { id: row.id, attempts: { lt: MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    throw invalid();
  }
}

async function loadRow(otpId: string): Promise<EmailOtp | null> {
  const id = Id.safeParse(otpId);
  if (!id.success) return null;
  return prisma.emailOtp.findUnique({ where: { id: id.data } });
}

// ───────────────────────── Public API ─────────────────────────

/** Hash password into payload, send code (direct sendMail). EMAIL_TAKEN. No account yet. */
export async function startEmailSignup(input: StartEmailSignupInput): Promise<{ otpId: string; resendAfter: number }> {
  const parsed = StartEmailSignupSchema.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid input", 400);
  const { purpose, name, email, password } = parsed.data;
  const now = new Date();

  let storeId: string | null = null;
  let extra: z.infer<typeof SignupExtra> | undefined;

  if (purpose === "CUSTOMER_SIGNUP") {
    if (!parsed.data.storeId) throw new AppError("VALIDATION", "Store is required", 400);
    storeId = parsed.data.storeId;
    await getStoreById(storeId); // NOT_FOUND for an unknown store
    const existing = await prisma.customer.findUnique({ where: { storeId_email: { storeId, email } }, select: { id: true } });
    if (existing) throw new AppError("EMAIL_TAKEN", "This email is already registered. Please log in.", 409);
  } else {
    if (parsed.data.storeId) throw new AppError("VALIDATION", "Invalid signup", 400);
    const ex = SignupExtra.safeParse(parsed.data.extra ?? {});
    if (!ex.success) throw new AppError("VALIDATION", ex.error.issues[0]?.message ?? "Invalid store details", 400);
    extra = ex.data;
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new AppError("EMAIL_TAKEN", "This email is already registered. Please log in.", 409);
    const slug = await checkSlug(extra.slug);
    if (!slug.available) throw new AppError("SLUG_TAKEN", slug.reason ?? "This subdomain is not available", 409);
  }

  if ((await codesSentLastHour(email, now)) >= MAX_CODES_PER_HOUR) {
    throw new AppError("RATE_LIMITED", "Too many codes requested. Try again later.", 429);
  }

  const passwordHash = await hashPassword(password);
  const code = randomDigits(6);
  const payload: Prisma.InputJsonObject = extra ? { name, passwordHash, extra } : { name, passwordHash };
  const row = await prisma.emailOtp.create({
    data: {
      email,
      purpose,
      storeId,
      codeHash: hashCode(code),
      payload,
      lastSentAt: now,
      expiresAt: addMinutes(now, OTP_TTL_MINUTES),
    },
    select: { id: true },
  });
  await sendCode(email, code, storeId);
  return { otpId: row.id, resendAfter: RESEND_COOLDOWN_SECONDS };
}

/** OTP scope: the row must match purpose (and storeId for customer rows) — a code from another store/flow is OTP_INVALID. */
export type OtpScope = { purpose: "CUSTOMER_SIGNUP" | "RESELLER_SIGNUP" | "PASSWORD_RESET"; storeId?: string; staff?: boolean };

/** Check code → create Customer in scope.storeId, or registerReseller with payload.extra {phone, storeName, slug} → THEN mark the code used (single use).
 *  A create error (EMAIL_TAKEN / SLUG_TAKEN) is thrown and leaves the code unused; unique email stops double accounts. */
export async function verifyEmailSignup(otpId: string, code: string, scope: OtpScope): Promise<
  { kind: "customer"; customer: CustomerDTO } | { kind: "reseller"; userId: string; storeId: string; slug: string }
> {
  if (scope.purpose === "PASSWORD_RESET") throw invalid();
  const row = await loadRow(otpId);
  if (!rowInScope(row, scope)) throw invalid();
  const now = new Date();
  await checkCode(row, code, now);

  const payload = SignupPayload.safeParse(row.payload);
  if (!payload.success) throw invalid();
  const { name, passwordHash, extra } = payload.data;

  if (row.purpose === "CUSTOMER_SIGNUP") {
    const storeId = row.storeId as string;
    try {
      const customer = await prisma.$transaction(async (tx) => {
        const created = await tx.customer.create({
          data: { storeId, name, email: row.email, passwordHash, emailVerifiedAt: now },
        });
        const claim = await tx.emailOtp.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: now } });
        if (claim.count !== 1) throw invalid();
        return created;
      });
      return { kind: "customer", customer: toCustomerDTO(customer) };
    } catch (e) {
      if (isUniqueViolation(e)) throw new AppError("EMAIL_TAKEN", "This email is already registered. Please log in.", 409);
      throw e;
    }
  }

  // RESELLER_SIGNUP: account first (own transaction), then claim the code.
  if (!extra) throw invalid();
  let result: { userId: string; storeId: string };
  try {
    result = await registerReseller({
      name,
      email: row.email,
      phone: extra.phone,
      storeName: extra.storeName,
      slug: extra.slug,
      passwordHash,
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      const meta = JSON.stringify((e as { meta?: unknown }).meta ?? {});
      if (meta.includes("slug")) throw new AppError("SLUG_TAKEN", "This subdomain is already taken. Please choose another.", 409);
      throw new AppError("EMAIL_TAKEN", "This email is already registered. Please log in.", 409);
    }
    throw e;
  }
  await prisma.emailOtp.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: new Date() } });
  const store = await getStoreById(result.storeId);
  return { kind: "reseller", userId: result.userId, storeId: result.storeId, slug: store.slug };
}

/** New code on the same row (lastSentAt + 60 s cooldown; ≤ 5 codes/email/hour via resendCount). Unknown/decoy id → same success shape. */
export async function resendOtp(otpId: string, scope: OtpScope): Promise<{ resendAfter: number }> {
  const ok = { resendAfter: RESEND_COOLDOWN_SECONDS };
  const row = await loadRow(otpId);
  if (!rowInScope(row, scope) || row.consumedAt) return ok;
  // Password reset must never reveal whether the email exists → limits are silent there.
  const silent = row.purpose === "PASSWORD_RESET";
  const now = new Date();

  const readyAt = addSeconds(row.lastSentAt, RESEND_COOLDOWN_SECONDS);
  if (readyAt.getTime() > now.getTime()) {
    if (silent) return ok;
    const wait = Math.ceil((readyAt.getTime() - now.getTime()) / 1000);
    throw new AppError("RATE_LIMITED", `Please wait ${wait} s before requesting a new code.`, 429);
  }
  if ((await codesSentLastHour(row.email, now)) >= MAX_CODES_PER_HOUR) {
    if (silent) return ok;
    throw new AppError("RATE_LIMITED", "Too many codes requested. Try again later.", 429);
  }

  const code = randomDigits(6);
  const updated = await prisma.emailOtp.updateMany({
    where: { id: row.id, consumedAt: null, lastSentAt: row.lastSentAt },
    data: {
      codeHash: hashCode(code),
      attempts: 0,
      resendCount: { increment: 1 },
      lastSentAt: now,
      expiresAt: addMinutes(now, OTP_TTL_MINUTES),
    },
  });
  if (updated.count !== 1) {
    // A concurrent resend won the race.
    if (silent) return ok;
    throw new AppError("RATE_LIMITED", "Please wait before requesting a new code.", 429);
  }
  await sendCode(row.email, code, row.storeId);
  return ok;
}

/** ALWAYS returns an otpId (a random decoy id when the email doesn't exist or is rate-limited) — identical response either way. staff → User; else Customer in storeId. */
export async function startPasswordReset(email: string, scope: { storeId?: string; staff?: boolean }): Promise<{ otpId: string }> {
  const parsedEmail = Email.safeParse(email);
  if (!parsedEmail.success) throw new AppError("VALIDATION", parsedEmail.error.issues[0]?.message ?? "Enter a valid email", 400);
  const addr = parsedEmail.data;
  const staff = scope.staff === true;
  if (!staff && !scope.storeId) throw new AppError("VALIDATION", "Store is required", 400);
  const storeId = staff ? null : (scope.storeId as string);
  const now = new Date();

  const exists = staff
    ? await prisma.user.findUnique({ where: { email: addr }, select: { id: true } })
    : await prisma.customer.findUnique({ where: { storeId_email: { storeId: storeId as string, email: addr } }, select: { id: true } });
  if (!exists) return { otpId: decoyId() };
  if ((await codesSentLastHour(addr, now)) >= MAX_CODES_PER_HOUR) return { otpId: decoyId() };

  const code = randomDigits(6);
  const row = await prisma.emailOtp.create({
    data: {
      email: addr,
      purpose: "PASSWORD_RESET",
      storeId,
      codeHash: hashCode(code),
      payload: { staff },
      lastSentAt: now,
      expiresAt: addMinutes(now, OTP_TTL_MINUTES),
    },
    select: { id: true },
  });
  await sendCode(addr, code, storeId);
  return { otpId: row.id };
}

/** Verify a PASSWORD_RESET code in scope (staff vs storeId must match the row) and set the new bcrypt password. */
export async function completePasswordReset(otpId: string, code: string, newPassword: string, scope: { storeId?: string; staff?: boolean }): Promise<void> {
  const pw = Password.safeParse(newPassword);
  if (!pw.success) throw new AppError("VALIDATION", pw.error.issues[0]?.message ?? "Invalid password", 400);
  const row = await loadRow(otpId);
  if (!rowInScope(row, { purpose: "PASSWORD_RESET", storeId: scope.storeId, staff: scope.staff === true })) throw invalid();
  const now = new Date();
  await checkCode(row, code, now);

  const passwordHash = await hashPassword(pw.data);
  const staff = row.storeId === null;
  await prisma.$transaction(async (tx) => {
    const claim = await tx.emailOtp.updateMany({
      where: { id: row.id, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    if (claim.count !== 1) throw invalid();
    const updated = staff
      ? await tx.user.updateMany({ where: { email: row.email }, data: { passwordHash } })
      : await tx.customer.updateMany({ where: { storeId: row.storeId as string, email: row.email }, data: { passwordHash } });
    if (updated.count !== 1) throw invalid();
  });
}
