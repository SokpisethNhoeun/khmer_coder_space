/** Language helpers shared by the harness, fast path and tools. */
import type { Lang } from "./types";

const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/;

/** "km" when the text contains Khmer script, else "en". */
export function detectLang(text: string): Lang {
  return KHMER.test(text) ? "km" : "en";
}

/** Pick the English or Khmer variant of a fixed UI string. */
export function t(lang: Lang, en: string, km: string): string {
  return lang === "km" ? km : en;
}
