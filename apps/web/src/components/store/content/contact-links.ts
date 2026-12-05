/** Phone value → `tel:` href with digits and "+" only; null when nothing usable remains. */
export function phoneHref(value: string): string | null {
  const cleaned = value.replace(/[^\d+]/g, "");
  return /\d/.test(cleaned) ? `tel:${cleaned}` : null;
}

/**
 * Telegram/WhatsApp value → external link.
 * https URL → as is · "@handle" → t.me · phone-like number → wa.me · anything else → null (shown as text).
 */
export function messengerHref(value: string): string | null {
  const v = value.trim();
  if (/^https:\/\/[^\s]+$/i.test(v)) return v;
  const handle = /^@([A-Za-z0-9_]{3,32})$/.exec(v);
  if (handle) return `https://t.me/${handle[1]}`;
  const digits = v.replace(/[^\d]/g, "");
  if (/^\+?[\d\s()-]+$/.test(v) && digits.length >= 6) return `https://wa.me/${digits}`;
  return null;
}
