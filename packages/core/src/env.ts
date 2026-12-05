import { z } from "zod";

/** Empty strings in .env mean "not set". */
const opt = () => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().optional());
const bool = (def: boolean) =>
  z.preprocess((v) => {
    if (typeof v !== "string" || v.trim() === "") return def;
    return ["1", "true", "yes", "on"].includes(v.trim().toLowerCase());
  }, z.boolean());

export const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  NODE_ENV: z.string().default("development"),

  AI_PROVIDER: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : "anthropic"),
    z.enum(["anthropic", "openai", "google", "openai-compatible"]),
  ),
  AI_API_KEY: opt(),
  AI_BASE_URL: opt(),
  AI_MODEL_CUSTOMER: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "claude-haiku-5-5"), z.string()),
  AI_MODEL_ADMIN: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "claude-haiku-5-5"), z.string()),

  // Host[:port] only — a scheme / trailing path is stripped (B.5). Offline local: set ROOT_DOMAIN=localhost:3000 in .env.
  ROOT_DOMAIN: z.preprocess(
    (v) =>
      typeof v === "string" && v.trim() !== ""
        ? v.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, "")
        : "fancy-affiliate-canon.ngrok-free.dev",
    z.string().min(1),
  ),
  PUBLIC_WEB_URL: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim().replace(/\/+$/, "") : "https://fancy-affiliate-canon.ngrok-free.dev"),
    z.string().url(),
  ),
  PUBLIC_PAY_BASE_URL: z.preprocess((v) => {
    if (typeof v !== "string" || v.trim() === "" || v.includes("YOUR_LAN_IP")) return undefined;
    return v;
  }, z.string().url().optional()),
  DEMO_AUTO_DELIVER: bool(true),

  GOOGLE_CLIENT_ID: opt(),
  GOOGLE_CLIENT_SECRET: opt(),
  GOOGLE_REDIRECT_URI: opt(),

  SMTP_HOST: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "smtp.gmail.com"), z.string()),
  SMTP_PORT: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : 465), z.number().int().positive()),
  SMTP_USER: opt(),
  SMTP_APP_PASSWORD: opt(),
  DEV_PRINT_OTP: bool(false),

  ADMIN_EMAIL: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "ahboy5518@gmail.com"), z.string().email()),
  ADMIN_PASSWORD: opt(),
  ADMIN_NOTIFY_EMAIL: opt(),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

/** Lazily parse process.env once. Throws a clear error naming the bad variable (never its value). */
export function getEnv(): Env {
  if (cached) return cached;
  const r = EnvSchema.safeParse(process.env);
  if (!r.success) {
    const names = r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration — ${names}`);
  }
  cached = r.data;
  return cached;
}

/** Base URL encoded into payment QR codes (falls back to PUBLIC_WEB_URL). */
export function payBaseUrl(): string {
  const e = getEnv();
  return (e.PUBLIC_PAY_BASE_URL ?? e.PUBLIC_WEB_URL).replace(/\/+$/, "");
}

export function isGoogleConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET && e.GOOGLE_REDIRECT_URI);
}

export function isSmtpConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.SMTP_USER && e.SMTP_APP_PASSWORD);
}

/** Emails/OTP codes are printed to the console instead of sent when DEV_PRINT_OTP=true or SMTP is not configured. */
export function shouldPrintMail(): boolean {
  // v2: Gmail is REQUIRED — print only when DEV_PRINT_OTP=true is set explicitly (local debugging).
  return getEnv().DEV_PRINT_OTP;
}

/** Admin alert address: ADMIN_NOTIFY_EMAIL, fallback ADMIN_EMAIL. */
export function adminNotifyEmail(): string {
  const e = getEnv();
  return e.ADMIN_NOTIFY_EMAIL ?? e.ADMIN_EMAIL;
}
