import { isAppError } from "@shop/core";

/** Env keys whose values must never reach the log, even inside an error message. */
const SECRET_KEYS = [
  "JWT_SECRET",
  "AI_API_KEY",
  "GOOGLE_CLIENT_SECRET",
  "SMTP_APP_PASSWORD",
  "ADMIN_PASSWORD",
  "DEMO_PASSWORD",
  "DATABASE_URL",
] as const;

const MAX_MESSAGE = 200;

function redact(text: string): string {
  let out = text;
  for (const key of SECRET_KEYS) {
    const value = process.env[key];
    if (value && value.length >= 4) out = out.split(value).join("[redacted]");
  }
  return out
    .replace(/(\w+:\/\/)[^\s/@]+@/g, "$1[redacted]@") // credentials inside URLs
    .replace(/\b\d{6}\b/g, "[redacted]"); // anything that looks like an OTP code
}

/** One short, single-line, secret-free description of an error (never stacks or bodies). */
export function describeError(err: unknown): string {
  if (isAppError(err)) return `${err.code}: ${redact(oneLine(err.message))}`;
  if (err instanceof Error) return `${err.name}: ${redact(oneLine(err.message))}`;
  return "unknown error";
}

function oneLine(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > MAX_MESSAGE ? `${flat.slice(0, MAX_MESSAGE)}...` : flat;
}

function line(level: "info" | "error", scope: string, message: string): string {
  return `${new Date().toISOString()} ${level.toUpperCase()} [${scope}] ${oneLine(message)}`;
}

export const log = {
  info(scope: string, message: string): void {
    console.info(line("info", scope, message));
  },
  error(scope: string, err: unknown): void {
    console.error(line("error", scope, describeError(err)));
  },
};
