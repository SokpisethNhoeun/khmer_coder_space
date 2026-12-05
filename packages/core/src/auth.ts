/** HMAC-SHA256(JWT_SECRET) signed payload with expiry: "base64url(payload).base64url(sig)". */
export function signPayload(data: Record<string, unknown>, ttlSeconds: number): string { throw new Error("NOT_IMPLEMENTED"); }
/** Timing-safe verify + expiry; data or null. */
export function verifyPayload<T extends Record<string, unknown>>(token: string | null | undefined): T | null { throw new Error("NOT_IMPLEMENTED"); }

