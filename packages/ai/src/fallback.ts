/**
 * Reply built from tool results when the model returned no text (§8 step 8).
 * After a successful read tool the user always gets the data (plain lines, no ids) plus a narrowing question,
 * never the canned "no answer" text. Tool outputs are JSON-safe objects with money as strings.
 */
import type { Lang } from "./types";
import { t } from "./lang";

export type ToolOutput = { toolName: string; output: unknown };

/** Tools whose output is not an answer for the user. */
const SKIP_TOOLS = new Set(["suggest_replies", "request_human_help"]);
/** Keys never shown (internal ids). */
const HIDDEN_KEY = /^(id|.*Id|.*Ids)$/;
/** Inline "| id:xxx" markers used by compact list lines. */
const INLINE_ID = /\s*\|\s*id:[A-Za-z0-9_-]+/g;
const MAX_LINES = 60;

type Prim = string | number | boolean;

function isPrim(v: unknown): v is Prim {
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** "totalPackages" → "Total packages". */
function humanKey(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function cleanValue(v: Prim): string {
  return String(v).replace(INLINE_ID, "").replace(/\s+/g, " ").trim();
}

/** Primitive fields of one object on one line: "Mobile Legends, $1.65, active". */
function primLine(o: Record<string, unknown>): string {
  return Object.entries(o)
    .filter(([k, v]) => !HIDDEN_KEY.test(k) && isPrim(v) && String(v) !== "")
    .map(([, v]) => cleanValue(v as Prim))
    .join(", ");
}

function collect(v: unknown, key: string | null, out: string[]): void {
  if (out.length > MAX_LINES * 4 || v === null || v === undefined) return;
  if (key && HIDDEN_KEY.test(key)) return;
  if (isPrim(v)) {
    const text = cleanValue(v);
    if (text) out.push(key ? `${humanKey(key)}: ${text}` : `- ${text}`);
    return;
  }
  if (Array.isArray(v)) {
    for (const item of v) {
      if (isPrim(item)) collect(item, null, out);
      else if (isRecord(item)) {
        const head = primLine(item);
        if (head) out.push(Object.values(item).some((x) => typeof x === "object" && x !== null) ? head : `- ${head}`);
        for (const [k, x] of Object.entries(item)) if (!isPrim(x)) collect(x, k, out);
      }
    }
    return;
  }
  if (isRecord(v)) {
    for (const [k, x] of Object.entries(v)) {
      if (isPrim(x)) collect(x, k, out);
      else if (isRecord(x)) {
        const line = primLine(x);
        if (line) out.push(`${humanKey(k)}: ${line}`);
      } else collect(x, k, out);
    }
  }
}

/**
 * Short plain-text reply from the latest useful tool result, or "" when there is none
 * (write proposals are handled by the approval card text).
 */
export function replyFromToolResults(results: ToolOutput[], lang: Lang): string {
  for (let i = results.length - 1; i >= 0; i -= 1) {
    const r = results[i];
    if (!r || SKIP_TOOLS.has(r.toolName) || !isRecord(r.output)) continue;
    const out = r.output;
    if (out.status === "awaiting_user_approval") continue;
    if (typeof out.error === "string") {
      return t(lang, `${out.error} Please try again or rephrase.`, `${out.error} សូមព្យាយាមម្តងទៀត ឬសួរម្យ៉ាងទៀត។`);
    }
    const lines: string[] = [];
    collect(out, null, lines);
    if (lines.length === 0) continue;
    const shown = lines.slice(0, MAX_LINES);
    const more = lines.length - shown.length;
    const tail =
      more > 0
        ? t(lang, `...and ${more} more. Tell me which one to show (for example one game).`, `...និង ${more} ទៀត។ សូមប្រាប់ខ្ញុំថាចង់មើលមួយណា។`)
        : t(lang, "Want more detail on any of these?", "ចង់ដឹងលម្អិតពីមួយណាទេ?");
    return [...shown, tail].join("\n");
  }
  return "";
}
