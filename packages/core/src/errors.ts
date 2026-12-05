export type ErrorCode =
  | "NOT_FOUND" | "UNAUTHORIZED" | "FORBIDDEN" | "VALIDATION"
  | "SLUG_TAKEN" | "EMAIL_TAKEN" | "STORE_UNAVAILABLE" | "PRICE_OUT_OF_RANGE"
  | "PAYMENT_EXPIRED" | "INSUFFICIENT_BALANCE"
  | "OTP_INVALID" | "OTP_EXPIRED" | "OTP_TOO_MANY" | "OAUTH_FAILED" | "EMAIL_NOT_VERIFIED"
  | "INVALID_STATE" | "RATE_LIMITED";

export class AppError extends Error {
  constructor(public code: ErrorCode, message: string, public status = 400) {
    super(message);
    this.name = "AppError";
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError || (typeof e === "object" && e !== null && (e as { name?: string }).name === "AppError");
}
