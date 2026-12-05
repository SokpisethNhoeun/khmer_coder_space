import type { CustomerDTO, StartEmailSignupInput } from "./types";
/** Hash password into payload, send code (direct sendMail). EMAIL_TAKEN. No account yet. */
export async function startEmailSignup(input: StartEmailSignupInput): Promise<{ otpId: string; resendAfter: number }> { throw new Error("NOT_IMPLEMENTED"); }
/** OTP scope: the row must match purpose (and storeId for customer rows) — a code from another store/flow is OTP_INVALID. */
export type OtpScope = { purpose: "CUSTOMER_SIGNUP" | "RESELLER_SIGNUP" | "PASSWORD_RESET"; storeId?: string; staff?: boolean };
/** Check code → create Customer in scope.storeId, or registerReseller with payload.extra {phone, storeName, slug} → THEN mark the code used (single use).
 *  A create error (EMAIL_TAKEN / SLUG_TAKEN) is thrown and leaves the code unused; unique email stops double accounts. */
export async function verifyEmailSignup(otpId: string, code: string, scope: OtpScope): Promise<
  { kind: "customer"; customer: CustomerDTO } | { kind: "reseller"; userId: string; storeId: string; slug: string }
> { throw new Error("NOT_IMPLEMENTED"); }
/** New code on the same row (lastSentAt + 60 s cooldown; ≤ 5 codes/email/hour via resendCount). Unknown/decoy id → same success shape. */
export async function resendOtp(otpId: string, scope: OtpScope): Promise<{ resendAfter: number }> { throw new Error("NOT_IMPLEMENTED"); }
/** ALWAYS returns an otpId (a random decoy id when the email doesn't exist or is rate-limited) — identical response either way. staff → User; else Customer in storeId. */
export async function startPasswordReset(email: string, scope: { storeId?: string; staff?: boolean }): Promise<{ otpId: string }> { throw new Error("NOT_IMPLEMENTED"); }
/** Verify a PASSWORD_RESET code in scope (staff vs storeId must match the row) and set the new bcrypt password. */
export async function completePasswordReset(otpId: string, code: string, newPassword: string, scope: { storeId?: string; staff?: boolean }): Promise<void> { throw new Error("NOT_IMPLEMENTED"); }

