/** bcryptjs cost 10. */
export async function hashPassword(pw: string): Promise<string> { throw new Error("NOT_IMPLEMENTED"); }
/** bcrypt compare; false (never throws) on malformed hashes. */
export async function verifyPassword(pw: string, hash: string): Promise<boolean> { throw new Error("NOT_IMPLEMENTED"); }
/** Random hex (default 32 bytes → 64 chars). */
export function randomToken(bytes?: number): string { throw new Error("NOT_IMPLEMENTED"); }
/** "ORD-" + 6 random A-Z0-9. */
export function newOrderCode(): string { throw new Error("NOT_IMPLEMENTED"); }
/** sha256 hex (OTP hashes: sha256(code + JWT_SECRET)). */
export function sha256Hex(input: string): string { throw new Error("NOT_IMPLEMENTED"); }
/** Random numeric code (crypto.randomInt), default 6 digits. */
export function randomDigits(length?: number): string { throw new Error("NOT_IMPLEMENTED"); }

