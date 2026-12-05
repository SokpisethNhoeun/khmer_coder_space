#!/usr/bin/env node
/**
 * Forbidden-pattern checker (BUILD_PROMPT Part A.4 "FORBIDDEN"). Plain Node, zero dependencies.
 * Walks apps/ and packages/ (skips node_modules, .next, generated) and prints file:line for each hit.
 * Exit 1 if anything is found.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const SCAN_DIRS = ["apps", "packages"];
const SKIP_DIRS = new Set(["node_modules", ".next", "generated", "dist", ".turbo", "migrations", ".git"]);
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

/** [name, regex] — applied per line. */
const LINE_RULES = [
  ["maxSteps (use stopWhen: stepCountIs(n))", /\bmaxSteps\b/],
  ["AI SDK `parameters:` (use inputSchema)", /parameters:\s*z\./],
  ['import from "@prisma/client" (use "@shop/db")', /from\s+["']@prisma\/client["']/],
  // Telegram BOT code is forbidden (web only). A "Telegram / WhatsApp" contact number in the footer is fine.
  ["Telegram bot code (web only)", /grammy|telegraf|node-telegram-bot-api|api\.telegram\.org|TELEGRAM_BOT/i],
  ["dangerouslySetInnerHTML", /dangerouslySetInnerHTML/],
  ["sonner import (use Sileo)", /from\s+["']sonner["']/],
  ["@clerk/* or @sentry/* import", /@clerk\/|@sentry\//],
  ["magicui", /magicui/],
  ["wallet top-up feature", /top.?up.?wallet|walletTopUp|topUpWallet/i],
  // whole words only: orderCode / "order code" / product names are fine; OTP codes, tokens, passwords, secrets, API keys are not
  ["console.log of secrets", /console\.log\([^)]*\b(token|password|secret|apiKey|otp|otpCode|(?<!order[ ._-]?)code)\b/i],
  ["float math on money", /(parseFloat|Number)\(\s*[^)]*\b(price|amount|balance|basePrice|sellPrice|profit|revenue)\b/i],
];

/** UI rule: lucide icons only — no emoji in .tsx/.jsx (Khmer text is fine). © ® ™ are Extended_Pictographic but allowed (footer "© Store"). */
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
/** Raw U+2028/U+2029 inside source break JS/TS parsing (happened in v1 run). */
const RAW_SEPARATORS = /[\u2028\u2029]/;

const hits = [];

function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      walk(full);
      continue;
    }
    const rel = relative(ROOT, full);
    if (/^middleware\.(ts|js)$/.test(basename(full))) {
      hits.push(`${rel}:1  middleware.ts file (Next 16 uses src/proxy.ts)`);
    }
    const ext = name.slice(name.lastIndexOf("."));
    if (!EXTS.has(ext)) continue;
    const lines = readFileSync(full, "utf8").split("\n");
    const isUi = ext === ".tsx" || ext === ".jsx";
    lines.forEach((line, i) => {
      for (const [label, re] of LINE_RULES) {
        if (re.test(line)) hits.push(`${rel}:${i + 1}  ${label}\n      ${line.trim().slice(0, 160)}`);
      }
      if (isUi && EMOJI.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line)) hits.push(`${rel}:${i + 1}  emoji in UI (use lucide-react icons)`);
      if (RAW_SEPARATORS.test(line)) hits.push(`${rel}:${i + 1}  raw U+2028/U+2029 character (use \\u2028 escape)`);
    });
  }
}

for (const d of SCAN_DIRS) walk(join(ROOT, d));

if (hits.length) {
  console.error(`check-rules: ${hits.length} violation(s)\n`);
  for (const h of hits) console.error(`  ${h}`);
  process.exit(1);
}
console.log("check-rules: OK (0 violations)");
