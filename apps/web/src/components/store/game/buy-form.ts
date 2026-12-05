/** Shared types + helpers for the game page buy form (client-safe). */
import { PRESETS, type FieldKey, type InputPresetName, type PlayerInput } from "@shop/core/client";

/** Raw form values: every preset field is a plain string in the form. */
export type PlayerFormValues = Record<FieldKey, string>;

export type FieldErrors = Partial<Record<FieldKey, string>>;

export type GamePackage = { id: string; name: string; price: string };

export type ValidationResult = { ok: true; data: PlayerInput } | { ok: false; errors: FieldErrors };

const FIELD_KEYS: readonly FieldKey[] = ["playerId", "zoneId", "server"];

function isFieldKey(v: unknown): v is FieldKey {
  return typeof v === "string" && (FIELD_KEYS as readonly string[]).includes(v);
}

/** Initial form values, prefilled from the customer's saved ids for this game. */
export function initialValues(saved: PlayerInput): PlayerFormValues {
  return { playerId: saved.playerId ?? "", zoneId: saved.zoneId ?? "", server: saved.server ?? "" };
}

/** Validates with the preset schema (which also strips fields the preset does not use). */
export function validatePlayerInput(preset: InputPresetName, values: PlayerFormValues): ValidationResult {
  const def = PRESETS[preset];
  const raw: Record<string, string> = {};
  for (const f of def.fields) raw[f.key] = values[f.key];

  const parsed = def.schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };

  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (isFieldKey(key) && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

/** Store-relative login URL that returns to this game with the package preselected. */
export function loginPath(slug: string, productId: string): string {
  const next = `/game/${slug}?package=${encodeURIComponent(productId)}`;
  return `/login?next=${encodeURIComponent(next)}`;
}
