import { EMAIL_TYPES, type EmailContext, type EmailType, type RenderedEmail } from "./types";
/** One template per EmailType → { subject, text, html } (HTML-escaped values; subject "… · {brand}"). */
export const EMAIL_TEMPLATES: Record<EmailType, (ctx: EmailContext) => RenderedEmail> = Object.fromEntries(
  EMAIL_TYPES.map((t) => [t, (): RenderedEmail => { throw new Error("NOT_IMPLEMENTED"); }]),
) as unknown as Record<EmailType, (ctx: EmailContext) => RenderedEmail>;
export function renderEmail(type: EmailType, ctx: EmailContext): RenderedEmail { throw new Error("NOT_IMPLEMENTED"); }
/** Sample data per type (worker preview script). */
export const EMAIL_SAMPLES: Record<EmailType, EmailContext> = {} as Record<EmailType, EmailContext>;

