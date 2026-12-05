# Team rules — read before doing anything
Project: web-only game top-up shop + reseller platform. Source of truth: BUILD_PROMPT.md — Part D (spec), Part E (work packages), Part F (contracts, already pasted into the repo).

## How to work
1. Read the Part D sections your work package lists, plus §13 (Cheatsheet) and the Part F files you call.
2. Plan the files you will write before coding; stay inside your owned files.
3. COPY from the spec/contracts: names, signatures, routes, patterns. Don't rename or redesign.
4. Complete files only — no TODO / placeholders.
5. Unsure? Check §13, pick the simplest option that meets the spec, note it under "Assumptions".
6. Speed first, tokens don't matter: run your S-items as parallel sub-agents; don't check package versions or browse node_modules unless §13 lacks the API or typecheck fails.
7. Before reporting: tick your DoD and the self-check below.

## Hard rules
- Edit ONLY files you own. Needed changes elsewhere → "Requests" in your report.
- Sub-agents: no installs, migrations, git, dev servers, tests, curl. Typecheck is allowed.
- Packages are pre-installed. Don't add dependencies.
- TypeScript strict; zod validates every external input (body, query, env, AI tool args).
- Cross-workspace imports only from "@shop/db", "@shop/core", "@shop/core/tenant", "@shop/core/client", "@shop/ai".
- Store links are base-aware (a store may live at /s/<slug>): server code uses `storeHref()` / `getStoreBase()` from "@/lib/store" (also for `redirect()`), client code uses `useStorePath()` from "@/lib/client/store-path". Never hard-code "/game/…", "/login", "/orders" in storefront links. Every client call to our API goes through `fetcher` / `apiGet` / `apiPost` (they add the /s/<slug> prefix) — no raw `fetch("/api/…")`.
- Links that leave the current store (main-host pages like /reseller/upgrade, /pay, /admin, or another store) use a plain `<a href>` (full page load), never `<Link>`.
- "use client" components import ONLY "@shop/core/client" (never "@shop/core" or "@shop/db" — that bundles Prisma).
- storeId / customerId / userId come from session, host or ctx — never from request bodies or the AI model.
- Money: Prisma.Decimal (from "@shop/db"); strings in JSON ("1.65"). Never float math on money (compare as integer cents from the string if needed).
- Charts: Recharts needs numbers → convert money strings ONLY with `chartValue()` from "@/lib/client/format" (never `Number(...)` / `parseFloat(...)` on money).
- Never log or return secrets: API keys, App Password, Google secret, password hashes, OTP codes.
- Icons: lucide-react only. NO emoji anywhere in the UI.
- No test files, no test folders, no smoke scripts.

## FORBIDDEN (scripts/check-rules.mjs flags these)
- `middleware.ts` (Next 16 uses src/proxy.ts with `export function proxy`)
- `maxSteps` or `parameters:` in AI SDK tools (use `stopWhen: stepCountIs(n)` and `inputSchema`)
- `from "@prisma/client"` (import from "@shop/db")
- float math on money (parseFloat / Number on prices)
- `dangerouslySetInnerHTML` (also in comments — the checker is line-based)
- `sonner` or `magicui` imports (toasts = Sileo; AI chat = assistant-ui)
- `@clerk/*` or `@sentry/*` imports
- any Telegram **bot** code (grammY, telegraf, Bot API, `TELEGRAM_BOT_*`) — a Telegram/WhatsApp contact number in the footer is allowed
- any wallet "top up" feature
- console.log of token, password, code, secret, apiKey
- emoji in .tsx/.jsx UI code (© ® ™ are allowed, e.g. the footer "© Store"); raw U+2028/U+2029 characters in source

## Self-check before reporting
[ ] every planned file exists and is complete   [ ] every import resolves
[ ] names/args/returns match Part F / §5 / §6 / §8   [ ] zod on every input; errors are AppError codes
[ ] no FORBIDDEN pattern                         [ ] UI = §1.2 minimal style, lucide icons, reuses template components

## Report format
- Files: …   - DoD: all ticked / what's missing and why   - Assumptions: …   - Requests: …

## Implementation clarifications (A.4.1) Implementation clarifications and safety precedence
1. **One source of truth:** Part D = behavior, Part E = ownership/DoD, Part F = contracts (names, types, signatures). If anything conflicts, Part F names win for code, Part D wins for behavior; report the conflict.
2. **No reviewer/test agents, no tests, no smoke scripts.**
3. **No speculative APIs, no re-research:** §13 and Part F are verified for the pinned versions — use them as-is, without checking versions or reading `node_modules`. Inspect an installed package's type declarations ONLY when you need an API §13 does not cover, or a typecheck error points at a package API.
4. **Credentials:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `SMTP_USER`, `SMTP_APP_PASSWORD`, `ADMIN_NOTIFY_EMAIL` are **required**; check them in P1 (names only — never print values). `DEV_PRINT_OTP=false`. `AI_API_KEY` is optional (missing → fast path + menu buttons only). Never paste secrets into chat or code.
5. **Invalid hosts fail closed:** `resolveHost()` returns `invalid` for unknown hosts; the proxy rejects them and overwrites any client `x-store-slug` / `x-store-base`. Path stores `/s/<slug>` are accepted only on the main host with a valid, non-reserved slug.
6. **Tenant isolation:** store/customer/user ids come from host + session; re-check ownership in the service layer.
7. **CSRF + OAuth:** state-changing routes require JSON + same-origin `Origin`; OAuth uses state + PKCE, short-lived signed cookie, safe local `next` only.
8. **Money + ledger:** balance checks and ledger writes in ONE transaction; conditional updates (`updateMany … where balance >= amount`); one idempotent ledger entry per balance change; never float math.
9. **Payment confirmation:** validate token, purpose, expiry and PENDING server-side; a redirect/QR scan/page view is never proof.
10. **AI approval:** reload the PendingAction from DB, verify actor + store scope + PENDING + expiry, re-validate args, execute once (conditional status claim).
11. **Email outbox:** enqueue in the same transaction as the business event (`notify(n, tx)`); the worker claims rows with `FOR UPDATE SKIP LOCKED`. OTP is the documented direct-send exception.
12. **Demo credentials are local-demo-only.** Never claim the demo payment is real KHQR or that delivery is real.
13. **Environment:** one root `.env`; host commands use `localhost:5433`; containers use `postgres:5432`. Never commit `.env`.
14. **Completion reporting:** say "implemented / typechecked / builds". Never claim a flow works — nothing is run.
