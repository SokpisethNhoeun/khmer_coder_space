import { createHash, randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_COST = 10;
const ORDER_CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ORDER_CODE_LENGTH = 6;

/** bcryptjs cost 10. */
export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, BCRYPT_COST);
}

/** bcrypt compare; false (never throws) on malformed hashes. */
export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  if (typeof pw !== "string" || typeof hash !== "string" || hash.length === 0) return false;
  try {
    return await bcrypt.compare(pw, hash);
  } catch {
    return false;
  }
}

/** Random hex (default 32 bytes → 64 chars). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

/** "ORD-" + 6 random A-Z0-9. */
export function newOrderCode(): string {
  let code = "";
  for (let i = 0; i < ORDER_CODE_LENGTH; i++) {
    code += ORDER_CODE_ALPHABET[randomInt(ORDER_CODE_ALPHABET.length)];
  }
  return `ORD-${code}`;
}

/** sha256 hex (OTP hashes: sha256(code + JWT_SECRET)). */
export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

/** Random numeric code (crypto.randomInt), default 6 digits. */
export function randomDigits(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += String(randomInt(10));
  return out;
}
