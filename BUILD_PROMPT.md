# BUILD_PROMPT.md — Game Top-up Shop + Reseller Platform (web only) — v2

> **Inputs = exactly 2 files in this folder:** `BUILD_PROMPT.md` (this file) and `seed-data/catalog.json` (games, packages, banners, image URLs). Build the project **in this folder** (the folder that contains this file = repo root; never use another path). Do not delete or move these two files. (`BUILD_PROMPT_SUMMARY.md`, if present, is a short human-review summary — ignore it during the build and leave it alone.)
>
> Keep Docker running. Work autonomously from start to finish. Do not pause after a phase or ask for routine confirmation. Stop only for a genuine blocker in Part A.5.
>
> **No testing:** no `test/`, `tests/`, `__tests__/`, test files, test suites, smoke scripts, curl flows or test agents. Trust the flow. The only checks are `typecheck`, `check:rules` and `next build` (P4).
>
> **No shell-based coding:** write source with file edit tools. The CLI is only for installs, Docker, Prisma, git and typecheck/build.
>
> **PRIORITY = TIME. Token cost does not matter.** Whenever there is a choice, pick the faster path: run independent steps in parallel, give every S-item its own sub-agent, never re-research what §13 / Part F already state. Tool and package versions are already verified on this machine — **skip all version checks**.
>
> **Fast + parallel (target ≈ 30 min):** one `npm install`, setup steps in parallel, ready-made contracts from **Part F** pasted in minutes, then **all 10 work-package agents** (each with its own sub-agents) launched **together at ≈ minute 5** (right after the ≈ 40 s UI CLIs).

| Part | What |
|---|---|
| **A** | Mission, phases, team, rules |
| **B** | Credentials — **Google login and Gmail SMTP are REQUIRED** |
| **C** | Setup: tools, install commands, template cleanup, `.env`, Docker |
| **D** | Product spec (§0–§13) — the source of truth for *what* to build |
| **E** | Work packages with Definition of Done (*who builds what*) |
| **F** | Contract files to paste verbatim (schema, seed, shared types, signatures, web plumbing, rules checker) |

---

# PART A — Mission & how to work

## A.1 Mission
You are **Claude Opus, lead engineer**. Build a working **demo** (app on port 3000, used through the public URL **`https://fancy-affiliate-canon.ngrok-free.dev`**, B.5) of a **web-only game top-up shop for Cambodia** with a **white-label reseller platform**, exactly as specified in Part D:
- 18 games (mobile, PC, gift cards) from `seed-data/catalog.json`, KHQR demo payment that always pays the **Admin's** QR.
- Resellers: $5 signup kept as **Wallet (deposit)**, refunded when they close the store; profit goes to **Earnings** (withdrawable). **No wallet top-up, ever.**
- Login: **Continue with Google** (required, working) or **email + password with 6-digit OTP at signup**, sent for real through Gmail (App Password).
- **Customers can upgrade themselves to reseller** ("Become a reseller", main store only).
- **Public access (B.5):** after the build, the human exposes port 3000 as **`https://fancy-affiliate-canon.ngrok-free.dev`**. That ONE domain serves everything: main store `/`, every reseller store at **`/s/<slug>`** (path-based stores, §2), `/admin`, `/dashboard`, pay page + QR. `<slug>.localhost:3000` keeps working locally.
- **Email-only notifications** (no Telegram, no in-app bell), sent by a small worker.
- AI assistant for customers, admin and resellers with a safety harness (fast path first, Approve for any change, never moves money). Customer chat is **closed by default** behind a robot "Ask AI" button.
- UI: free **Kiranism next-shadcn-dashboard-starter** template for **everything** — the admin/reseller dashboards AND the customer storefront (same sidebar shell, styled per §1.2). Minimal style, **lucide icons only, no emoji**.
- **No Telegram code anywhere.**

## A.2 Phases — target ≈ 30 minutes, no pauses between phases

| Clock | Phase | Lead does | Gate |
|---|---|---|---|
| 0–1 min | **P0 Checks** | C.1 Docker daemon + port 5433 (no version checks) + C.1b required `.env` keys | keys present (else STOP, A.5) |
| 1–4 min | **P1 Setup** | C.2 fast setup: parallel clone / Postgres / root files, template cleanup, write all `package.json` files (F.12), paste Part F contracts + stubs, write CLAUDE.md/AGENTS.md, **one** `npm install`, `prisma migrate dev --name init` + `db seed` | install + migrate + seed OK |
| ≈ 4–5 min | **UI CLIs (≈ 40 s)** | shadcn auth blocks + assistant-ui thread (C.2 step 7) | files exist in `components/blocks/auth` + `components/assistant-ui` |
| **≈ 5 min** | **Launch all 10** | Launch **WP1–WP10 in ONE message, each with `run_in_background: true`** (C.2 step 8) | — |
| 5–7 min | **Lead, while agents work** | P2.3 shell bits, commit them (A.2a) | — |
| 5–22 min | **P3 Build** | As each report arrives: **commit that WP at once (A.2a)**, then read it; review every money/auth file; answer "Requests" | all 10 WPs reported + committed |
| 22–30 min | **P4 Integrate + P5 Hand-over** | `npm run typecheck`, `npm run check:rules`, `npm run build`; fix errors (parallel fixer agents, one per file group); review WP5's README; commit after each green gate (A.2a) | 0 errors, build OK |

Commits: **one commit per finished feature** — see A.2a. **Do not start dev servers, run flows, write smoke scripts or curl the app.**

### A.2a Commits — one per finished feature (lead only, local only)
Goal: `git log --oneline` reads as a feature list, so the human can check each feature on its own (`git show --stat <hash>`, `git diff <hash>~1 <hash>`).
- **Local only:** never `git remote add`, never `git push` — the human connects the remote later. Agents and sub-agents never run git; only the lead commits.
- **Commit a WP the moment its report arrives** (before you review it), with the helper below. It stages ONLY that WP's OWN paths, because the other agents are still writing in the same tree. **Never `git add -A` / `git commit -a` between the launch and the end of P3.**
- Review fixes and "Requests" you apply → a separate commit: `node /tmp/wp-commit.mjs "fix(wpN): <what>" <files you edited>`.
- A WP that ends incomplete is still committed, with ` (partial — see report)` at the end of the message. One commit per WP — never several WPs in one commit.
- Copy the helper to `/tmp/wp-commit.mjs` (outside the repo) in C.2 step 4, next to the F.0 extractor. Run every command from the repo root.

```js
// One-off helper (keep it OUTSIDE the repo, e.g. /tmp/wp-commit.mjs). Lead only — agents never run git.
// Commits ONLY the given paths = one finished feature, while other agents keep writing in the same tree.
// Usage: node /tmp/wp-commit.mjs "<message>" <path|glob>... [':!<excluded path>' ...]
// Missing paths are skipped (plain `git add` aborts when one pathspec matches nothing); no changes → no commit.
import { execFileSync } from "node:child_process";

const [msg, ...specs] = process.argv.slice(2);
if (!msg || specs.length === 0) {
  console.error('usage: node /tmp/wp-commit.mjs "<message>" <path>... [":!<excluded path>" ...]');
  process.exit(1);
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const excludes = specs.filter((s) => s.startsWith(":!"));
const live = specs.filter(
  (s) => !s.startsWith(":!") && git("ls-files", "-m", "-o", "-d", "--exclude-standard", "--", s, ...excludes).trim() !== "",
);
if (live.length > 0) git("add", "-A", "--", ...live, ...excludes);
const staged = git("diff", "--cached", "--name-only").trim();
if (!staged) {
  console.log(`nothing to commit — ${msg}`);
  process.exit(0);
}
git("commit", "-q", "-m", msg);
console.log(`${git("log", "-1", "--format=%h %s").trim()} (${staged.split("\n").length} files)`);
```

| When | Command |
|---|---|
| C.2 step 3 | `git add -A && git commit -qm "chore: import Kiranism template"` (the cleanup script needs a commit) |
| C.2 step 8, **before** the launch | `git add -A && git commit -qm "chore: setup + contracts"` |
| after P2.3 | `node /tmp/wp-commit.mjs "chore(p2.3): web shell bits" apps/web/src/app/layout.tsx apps/web/src/components/layout/providers.tsx apps/web/next.config.ts apps/web/src/components/ui/chart.tsx` |
| WP1 reports | `node /tmp/wp-commit.mjs "feat(wp1): core catalog, content, email" packages/core/src/{crypto,qr,settings,stores,catalog,banners,emails,notifications}.ts` |
| WP2 reports | `node /tmp/wp-commit.mjs "feat(wp2): accounts and auth — OTP, Google OAuth" packages/core/src/{customers,staff,otp,auth,mail,oauth}.ts` |
| WP3 reports | `node /tmp/wp-commit.mjs "feat(wp3): money — resellers, wallet, orders, payments, reports" packages/core/src/{resellers,wallet,orders,payments,reports,ailogs}.ts` |
| WP4 reports | `node /tmp/wp-commit.mjs "feat(wp4): AI harness" packages/ai/src` |
| WP5 reports | `node /tmp/wp-commit.mjs "feat(wp5): email worker + README" apps/worker/src README.md` |
| WP6 reports | `node /tmp/wp-commit.mjs "feat(wp6): storefront shell + catalog" 'apps/web/src/app/(store)/'{layout.tsx,page.tsx,games,game,about,contact,terms,privacy} apps/web/src/components/store apps/web/src/app/api/{store,catalog,banners} ':!apps/web/src/components/store/checkout' ':!apps/web/src/components/store/account' ':!apps/web/src/components/store/auth'` |
| WP7 reports | `node /tmp/wp-commit.mjs "feat(wp7): checkout, demo KHQR pay, customer auth" 'apps/web/src/app/(store)/'{checkout,orders,account,login,register,forgot-password} apps/web/src/app/{pay,auth} apps/web/src/app/api/{customer,orders,payments,pay,otp} apps/web/src/components/store/{checkout,account,auth} apps/web/src/components/blocks/auth` |
| WP8 reports | `node /tmp/wp-commit.mjs "feat(wp8): AI chat UI" apps/web/src/components/{chat,assistant-ui} apps/web/src/app/api/ai` |
| WP9 reports | `node /tmp/wp-commit.mjs "feat(wp9): staff shell + admin panel" apps/web/src/components/layout apps/web/src/config apps/web/src/types/index.ts 'apps/web/src/hooks/use-nav.ts*' 'apps/web/src/hooks/use-breadcrumbs.ts*' apps/web/src/components/{breadcrumbs,search-input,icons,user-avatar-profile}.tsx apps/web/src/components/{kbar,themes,admin,modal} 'apps/web/src/components/nav-*' apps/web/src/app/admin apps/web/src/app/api/admin ':!apps/web/src/components/layout/providers.tsx'` |
| WP10 reports | `node /tmp/wp-commit.mjs "feat(wp10): reseller signup, upgrade, dashboard" apps/web/src/app/{staff,reseller,dashboard} apps/web/src/app/api/{auth,oauth,reseller} apps/web/src/components/dashboard` |
| all 10 reported | `node /tmp/wp-commit.mjs "chore: remaining P3 changes" .` (no changes → no commit) |
| P4: typecheck + check:rules 0 errors | `node /tmp/wp-commit.mjs "fix(p4): typecheck + check:rules clean" .` |
| P4: build OK | `node /tmp/wp-commit.mjs "fix(p4): production build passes" .` |
| P5 end | `node /tmp/wp-commit.mjs "chore: hand-over" .` — then `git status --short` must be empty (`.env` stays ignored) |

## A.3 Team — 10 agents, each with sub-agents
- **10 top-level work-package agents** (Part E), all launched **in a single message at ≈ minute 5**, **each with `run_in_background: true`** (otherwise the launch blocks the lead until all 10 finish).
- The UI CLIs (C.2 step 7, ≈ 40 s) run **before** the launch, so every file and package exists when agents start.
- Each WP owner **launches one sub-agent per S-item** in its block (all in parallel, one message, `run_in_background: true`) right after its own FIRST items — speed over tokens. Sub-agents never launch further agents.
- Every brief = the WP block text from Part E + "Follow CLAUDE.md. § numbers refer to Part D of BUILD_PROMPT.md. Contracts (Part F) already exist in the repo — import them, never redefine them." Exact owned files; no two agents own the same file.
- Agents write code and may run `npx tsc --noEmit -p .` in their workspace. They **must not** run installs, migrations, git, dev servers, tests or curl.
- Other WPs' bodies may still be stubs (`NOT_IMPLEMENTED`) while you work — code against the Part F signatures; that is expected.
- For the first ≈ 2 min after the launch, `npm run typecheck -w web` may still show template errors in the lead's P2.3 files (`app/layout.tsx`, `components/layout/providers.tsx`, `components/ui/chart.tsx`, `next.config.ts`) — not yours; ignore them and never edit those files.
- Every agent ends with the A.4 report format. The lead reads every report.
- P4 launches **fixer** agents in parallel — one per group of failing files (no two fixers on the same file); each gets only its list of type/build/rules errors (no reviewers, no testers).
- **One shared working tree — do NOT use git worktrees, branches or `isolation: "worktree"` for agents.** Strict file ownership prevents conflicts; worktrees would need an `npm install` per agent and a merge step.

## A.4 Rules — CLAUDE.md and AGENTS.md = the A.4.1 list below + the fenced block (write both during P1 step 4)

## A.4.1 Implementation clarifications and safety precedence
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

```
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
```

## A.5 Autonomous execution — do not stop until the project is finished
Execute P1 → P5 without asking permission. When a gate fails, fix it and re-run the check. When a package/API differs from the prompt, inspect the installed version, pick the safest compatible option that preserves Part D, record it, continue. If a sub-agent fails, recover or reassign its work.

**Only valid reasons to stop and ask the human:**
- Docker or Node is missing/broken and you cannot fix it.
- A **required `.env` key** (A.4.1 #4) is missing or empty in P1 → stop immediately, list the missing **names** (never values), and wait.
- A missing decision would change money movement, legal/financial behavior or destructive data deletion, and no safe default exists.

Never ask the human to paste secrets into chat. Never print `.env` values.

## A.6 Final message to the human
Short: what was implemented, that typecheck/rules/build pass (or the exact remaining errors), how to run (`docker compose up -d postgres`, `npm run dev -w web`, `npm run dev -w worker`), URLs on the public domain (`https://fancy-affiliate-canon.ngrok-free.dev`, `https://fancy-affiliate-canon.ngrok-free.dev/s/demo`, `…/staff/login` → `/admin` ahboy5518@gmail.com / sethadmin, `…/staff/login` → `/dashboard` ahboy5519@gmail.com / sethadmin, customer `…/login` or `…/s/demo/login` ahboy551819@gmail.com / sethadmin; `localhost:3000` / `demo.localhost:3000` still work locally) — passwords = `ADMIN_PASSWORD` / `DEMO_PASSWORD`, default sethadmin), the demo script to try, the merged Assumptions list, and the commit list (`git log --oneline` — one commit per feature, local only, no remote; check one with `git show --stat <hash>`). State clearly that no flow was run or tested.
**Public (ngrok) block — always include:** run commands from C.6 "Public" (production build + worker + `ngrok http --url=fancy-affiliate-canon.ngrok-free.dev 3000`), public URLs `https://fancy-affiliate-canon.ngrok-free.dev` (main store), `…/s/demo` (demo reseller store), `…/staff/login`, `…/admin`, `…/dashboard`, and the B.5 checklist (Google Console origin + redirect URI + Publish app, change `ADMIN_PASSWORD` / `DEMO_PASSWORD` before sharing, never `--host-header=rewrite`).

---

# PART B — Credentials (REQUIRED before the run)

> Web only, so **no Telegram tokens**. Put everything **only in `.env`** — never in chat, code or this file. The agent checks the **names** in P1 and stops if a required one is empty.

| # | Credential | `.env` keys | Required? |
|---|---|---|---|
| 1 | Google OAuth client | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | **Yes** |
| 2 | Gmail App Password (OTP + all notification emails) | `SMTP_USER`, `SMTP_APP_PASSWORD` (`DEV_PRINT_OTP=false`) | **Yes** |
| 3 | Admin alert email | `ADMIN_NOTIFY_EMAIL` | **Yes** |
| 4 | AI API key (any provider with tool calling) | `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL_CUSTOMER`, `AI_MODEL_ADMIN` | Optional |
| 5 | PC LAN IP (phone QR scan) | `PUBLIC_PAY_BASE_URL` | Optional |
| 6 | App secret (agent generates) | `JWT_SECRET` | Agent |
| 7 | Admin login + demo settings | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_PASSWORD`, `DEMO_AUTO_DELIVER` | Defaults OK (change both passwords before sharing the public URL) |
| 8 | Public URL (ngrok, B.5) | `ROOT_DOMAIN`, `PUBLIC_WEB_URL`, `GOOGLE_REDIRECT_URI` | Preset in F.12d (not secrets) |

### B.1 Google login (OAuth client) — required
console.cloud.google.com → New project `topup-shop` → **OAuth consent screen**: External, app name, support + developer email; **Test users**: add every Google account you will log in with; scopes `openid email profile` → **Credentials → Create OAuth client ID → Web application**:
- Authorized JavaScript origins: `http://localhost:3000` **and** `https://fancy-affiliate-canon.ngrok-free.dev`
- Authorized redirect URIs: `http://localhost:3000/api/oauth/google/callback` **and** `https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback`
- **Public users:** OAuth consent screen → **Publish app** ("In production"). While it stays in "Testing", only the listed test users can use Google login. `openid email profile` are non-sensitive scopes — no Google verification needed.
```
GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...
GOOGLE_REDIRECT_URI=https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback
```
One redirect URI serves all stores (`/s/<slug>`, `demo.localhost` etc.); the app sends users back to their store. The app uses the ONE `GOOGLE_REDIRECT_URI` from `.env` — with the B.5 values that is the ngrok URL, so Google login always goes through the public domain (a user who starts on `demo.localhost` comes back logged in at `…/s/demo`). Google rejects nip.io/IP redirects. Console changes can take a few minutes.

### B.2 Gmail App Password — required
myaccount.google.com → Security → 2-Step Verification ON → search "App passwords" → create `TopUp Shop` → copy 16 chars **without spaces**.
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=yourshop@gmail.com
SMTP_APP_PASSWORD=abcdefghijklmnop
DEV_PRINT_OTP=false
ADMIN_NOTIFY_EMAIL=you@gmail.com
```
~500 emails/day on personal Gmail. First emails may land in Spam. If it leaks, delete the App password and create a new one.

### B.3 AI key — optional
Anthropic (default): console.anthropic.com → API Keys. Others: OpenAI, Google, or any OpenAI-compatible endpoint (OpenRouter, Ollama `http://host.docker.internal:11434/v1`, …). Model must support tool calling.
```
AI_PROVIDER=anthropic
AI_API_KEY=sk-ant-...
AI_MODEL_CUSTOMER=claude-haiku-5-5
AI_MODEL_ADMIN=claude-haiku-5-5
```

### B.4 LAN IP — optional
Linux `hostname -I`, macOS `ipconfig getifaddr en0`, Windows `ipconfig` → `PUBLIC_PAY_BASE_URL=http://192.168.1.10:3000`. Same Wi-Fi. Without it, use **Simulate scan**. With the B.5 public URL, leave it **empty**: QR codes then use `PUBLIC_WEB_URL` (ngrok) and any phone, on any network, can scan them.

### B.5 Public URL (ngrok) — after the build
The human runs ngrok after the build; this run never starts servers or ngrok. The app must work behind it:
```
ROOT_DOMAIN=fancy-affiliate-canon.ngrok-free.dev
PUBLIC_WEB_URL=https://fancy-affiliate-canon.ngrok-free.dev
GOOGLE_REDIRECT_URI=https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback
PUBLIC_PAY_BASE_URL=
```
- `ROOT_DOMAIN` is the **host only** (no `https://`); `PUBLIC_WEB_URL` and `GOOGLE_REDIRECT_URI` are full `https://` URLs. Google login always uses the ngrok redirect URI, even when you browse on `localhost:3000`.
- **One domain, no subdomains:** free ngrok cannot serve `demo.fancy-affiliate-canon.ngrok-free.dev`, so reseller stores are public at **`https://fancy-affiliate-canon.ngrok-free.dev/s/<slug>`** (§2 path-based stores). All generated store links (emails, dashboard "store URL", Google SSO return) use this form via `storeBaseUrl()` (F.3).
- **Run in production mode for the public** (faster, no dev error overlay with source code): C.6 "Public".
- **ngrok command:** `ngrok http --url=fancy-affiliate-canon.ngrok-free.dev 3000` (older agents: `--domain=`). **Never `--host-header=rewrite`** — the app reads the Host header for store resolution and the same-origin (CSRF) check.
- ngrok free shows visitors a one-time "You are about to visit…" page; they click **Visit Site** once. The laptop, Docker, web and worker must stay running.
- **Before sharing the URL:** set strong `ADMIN_PASSWORD` and `DEMO_PASSWORD` in `.env`, then `npm run db:seed` (the seed re-applies both passwords). Gmail sends ≈ 500 emails/day; public AI chat spends your `AI_API_KEY` credits (customers must log in, 10 messages/min each).
- Local use still works (`localhost:3000`, `demo.localhost:3000`, `localhost:3000/s/demo`), but QR/pay links and emails point to the ngrok URL; for offline local work set `ROOT_DOMAIN=localhost:3000`, `PUBLIC_WEB_URL=http://localhost:3000` and the localhost `GOOGLE_REDIRECT_URI`.

---

# PART C — Setup (P1)

### C.1 Check tools (P0)
**No version checks** — Node, npm, Docker Compose, git and the pinned package versions are already verified on this machine. Only check what can change between runs, in ONE command: `docker info >/dev/null 2>&1 && echo docker-ok || echo DOCKER-DOWN; ss -ltn | grep -E ':(5433|3000)\b' || echo ports-free`. Docker daemon not running → stop (A.5). Port **5433** must be free (`ss -ltn`) — Postgres binds it in step 2; busy → report and STOP (never kill other projects' processes). Port 3000 busy = warning only (this run never starts a dev server); mention it in the final message.

### C.1b Required `.env` (P0, before anything else)
If `.env` does not exist: create it from F.12d with a generated `JWT_SECRET` (write it, never print it), then **stop** and tell the human which required keys to fill (A.5). If it exists: check that every required key (A.4.1 #4) is non-empty — print only the names of missing keys. Ensure `DEV_PRINT_OTP=false` and `DATABASE_URL` uses port 5433. Ensure the B.5 public values exactly (not secrets — overwrite them if different): `ROOT_DOMAIN=fancy-affiliate-canon.ngrok-free.dev` (host only — no `https://`, no trailing `/`), `PUBLIC_WEB_URL=https://fancy-affiliate-canon.ngrok-free.dev`, `GOOGLE_REDIRECT_URI=https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback` (never the localhost one), and `PUBLIC_PAY_BASE_URL` empty.

### C.2 Fast setup (P1 + P1b) — run independent steps in parallel
Use background shells for long steps and keep writing files while they run.

```bash
# 1) write `.gitignore` FIRST (F.12 — it keeps .env out of every commit), then the other F.12 root files with the editor:
#    package.json, tsconfig.base.json, docker-compose.yml, Dockerfile.dev, .env.example, scripts/check-rules.mjs
git init -q
git check-ignore -q .env && echo ".env ignored"                  # must print ".env ignored" before any commit

# 2) IN PARALLEL (background):
docker compose up -d postgres                                   # host port 5433
git clone -q --depth 1 https://github.com/Kiranism/next-shadcn-dashboard-starter.git apps/web

# 3) template: remove lockfiles, commit once (the cleanup script requires a commit), clean up (plain node, no deps needed)
rm -rf apps/web/.git apps/web/bun.lock apps/web/bun.lockb apps/web/pnpm-lock.yaml apps/web/package-lock.json apps/web/yarn.lock
git add -A && git commit -qm "chore: import Kiranism template"
cd apps/web
node scripts/cleanup.js clerk kanban chat ai-chat notifications examples sentry
echo vercel | node scripts/cleanup.js themes                    # keep ONE neutral theme
rm -rf src/app/dashboard/product src/app/dashboard/users src/app/api/products src/app/api/users \
  src/features src/constants/mock-api.ts src/constants/mock-api-users.ts src/lib/query-client.ts \
  src/components/layout/query-provider.tsx src/components/layout/cta-github.tsx \
  src/components/file-uploader.tsx src/components/forms/fields/file-upload-field.tsx src/components/ui/sonner.tsx \
  src/app/dashboard/overview src/app/dashboard/page.tsx src/app/page.tsx scripts/cleanup-templates scripts/cleanup.js bunfig.toml Dockerfile.bun .npmrc
cd ../..
```
4) While the clone/cleanup run: write every `package.json` from **F.12** (root, db, core, ai, worker; edit `apps/web/package.json` as described there) and the workspace `tsconfig.json` files with the editor. Copy the **A.2a commit helper** to `/tmp/wp-commit.mjs`. Then copy the **F.0 extractor** to `/tmp/extract-part-f.mjs` (outside the repo) and run `node /tmp/extract-part-f.mjs .` — it writes **all Part F contract files + the F.6 stubs + `packages/core/src/index.ts`** byte-for-byte (allowed exception to "no shell-based coding": it copies spec text, it doesn't author code). Write **`CLAUDE.md` + `AGENTS.md`** (A.4). Replace `apps/web/CLAUDE.md` and `apps/web/AGENTS.md` with one line: `Follow ../../CLAUDE.md — the root rules override this template's conventions.` and `rm -rf apps/web/.claude` (template skills teach TanStack Form / tabler / React Query). Remove the `FileUploadField` import/entry from `apps/web/src/lib/form.ts`. Remove the deleted `cta-github` import/usage from `apps/web/src/components/layout/header.tsx` (only that line — it must happen BEFORE the launch, because WP9 owns `components/layout/**` from then on).
```bash
# 5) ONE install for the whole monorepo (≈ 2 min)
npm install --no-audit --no-fund    # ERESOLVE → add --legacy-peer-deps

# 6) database
npm exec -w @shop/db -- prisma migrate dev --name init          # Prisma 7 does NOT generate the client here
npm exec -w @shop/db -- prisma generate                         # required before the seed
npm exec -w @shop/db -- prisma db seed                          # 18 games, 71 products, 3 banners
npx tsc --noEmit -p packages/core & npx tsc --noEmit -p packages/ai & npx tsc --noEmit -p apps/worker & wait   # background shell — run step 7 meanwhile
```

```bash
# 7) web UI pieces (≈ 40 s, BEFORE the launch) — `yes n |` never overwrites the template's existing ui files
#    first set apps/web/components.json "iconLibrary": "lucide" (editor) so generated blocks use lucide
cd apps/web
yes n | npx -y shadcn@latest add login-03 signup-03     # otp-03 does NOT exist for base-nova → use ui/input-otp
mkdir -p src/components/blocks/auth && mv src/components/login-form.tsx src/components/signup-form.tsx src/components/blocks/auth/ && rm -rf src/app/login src/app/signup
yes n | ASSISTANT_UI_ALLOW_AGENT=1 npx -y assistant-ui@latest add thread --force    # required by this prompt
cd ../.. && npm install --no-audit --no-fund   # picks up deps the CLIs added (cn, remark-gfm, tw-shimmer …; ≈ 3 s)
```
8) `git add -A && git commit -qm "chore: setup + contracts"` (the last `git add -A` until P3 ends — A.2a), then **launch ALL 10 agents (WP1–WP10) now — one message, every agent with `run_in_background: true`.** Then, while they work: P2.3 shell bits (Part E) → commit them with the A.2a `chore(p2.3)` line. Commit each WP the moment its report arrives (A.2a table). Web typecheck = `npm run typecheck -w web` (the template pins TypeScript 7 in `apps/web`; root packages use TS 5).

Notes: the template's `apps/web/CLAUDE.md`/`AGENTS.md` describe its own conventions (TanStack Form, tabler icons, React Query) — **this prompt wins**: react-hook-form, lucide, no React Query. Keep the template's `LICENSE`. Skip `docker pull node:22-alpine` unless you run the full Docker profile.

### C.6 Three ways to run
- While building: `docker compose up -d postgres`, then `npm run dev -w web` and `npm run dev -w worker`.
- Everything in Docker: `docker compose --profile app up --build`.
- **Public (ngrok, B.5):** `docker compose up -d postgres` → `npm run build` → `npm run start -w web` (port 3000) + `npm run start -w worker` → `ngrok http --url=fancy-affiliate-canon.ngrok-free.dev 3000`. Rebuild after code changes.

### C.7 Finish setup
Covered by C.2 step 8. `.env` is never committed.

---

# PART D — Product spec (source of truth)

## 0. Product summary
A **web-only** game top-up shop (18 games from `seed-data/catalog.json`) with:
- **Main shop** (owned by Admin): `https://fancy-affiliate-canon.ngrok-free.dev` (`PUBLIC_WEB_URL`; locally `localhost:3000`).
- **Admin** panel `https://fancy-affiliate-canon.ngrok-free.dev/admin` (locally `localhost:3000/admin`).
- **Resellers**: white-label store at `<main host>/s/<slug>` (public via ngrok, B.5) and `<slug>.localhost:3000` (local), dashboard `<main host>/dashboard`, store-scoped AI.
- **Payment**: KHQR style. **Demo mode**: QR opens a demo pay page which confirms payment.
- **AI**: customer AI (store chat) and admin/reseller AI behind a **harness**.
- **Notifications**: **email only** via Gmail. **No Telegram.**
- **UI**: **Kiranism** template shell for every area (§1.1), minimal style (§1.2).

### Decisions (locked)
| Topic | Decision |
|---|---|
| Products | 18 games, 71 packages, 3 banners — **loaded from `seed-data/catalog.json`** (demo prices, image URLs) |
| Stack | TypeScript **npm workspaces**, Next.js 16, PostgreSQL 16 + Prisma 7, Vercel AI SDK 7. **Web only** |
| Runtime | Docker for Postgres (and optional full stack) |
| Reseller signup | `/reseller/register`: Google or email + OTP; **or** a logged-in main-store customer upgrades ("Become a reseller", §4.13) |
| Reseller activation | Pays **$5** via demo KHQR → money to Admin → **$5 credited to Wallet (deposit)** → store **auto-active** |
| Who customers pay | **Always the Admin's QR**, on every store |
| Reseller earnings | `profit = resellerPrice − basePrice`, credited to **Earnings** when **DELIVERED** |
| Wallet | **Two balances, no top-up.** Wallet (deposit) refunded on close; Earnings withdrawable (min $5) |
| Login | **Continue with Google (required, working)** or email + password with 6-digit email OTP at signup (real Gmail). Admin: email + password only |
| Reseller price rule | `basePrice ≤ price ≤ basePrice × (1 + maxMarkupPercent/100)` (default max 50%) |
| Reseller features | Branding (name, logo, color, welcome), **own banners**, **own footer contact**, own prices, reports, email alerts, store AI |
| Branding | **Fully white-label** on reseller stores; only the pay page shows the Admin merchant name. "Become a reseller" only on the main store |
| Customers | Separate per store |
| Notifications | Email only, via the `Notification` outbox + worker (§7) |
| Failed top-up | FAILED → Admin refunds manually → REFUNDED. No profit |
| AI provider | Any (env); default Claude Haiku 5.5. Missing key → fast path only |
| AI roles | **Customer + admin + reseller** (all three) |
| Language | UI English; AI replies in the user's language (Khmer/English) |
| AI approval | Read = automatic. Write = Approve/Cancel card. Money movement = never by AI |
| Icons | lucide-react only; **no emoji** |
| Accent color | Main store **#2563eb**; reseller store = its `primaryColor` |

---

## 1. Tech stack & monorepo
```
<this folder>/                ← repo root (the folder containing BUILD_PROMPT.md)
├─ BUILD_PROMPT.md            input (do not edit)
├─ seed-data/catalog.json     input (do not edit) — read by packages/db/prisma/seed.ts
├─ apps/
│  ├─ web/                    Next.js 16 from the Kiranism starter: storefront, admin, dashboard, API
│  └─ worker/                 Node: demo delivery, payment expiry, email sender
├─ packages/
│  ├─ db/                     Prisma schema, client, seed           (@shop/db)
│  ├─ core/                   Business logic, zod schemas, DTOs      (@shop/core, @shop/core/client, @shop/core/tenant)
│  └─ ai/                     AI harness, tools, prompts             (@shop/ai)
├─ scripts/check-rules.mjs
├─ docker-compose.yml · Dockerfile.dev · .env.example · tsconfig.base.json · package.json
```

| Workspace | Packages |
|---|---|
| all | `typescript@5`, `zod@4`, `tsx` (dev), `@types/node` |
| web | `next@16`, `react@19`, `tailwindcss@4`, `jose`, `@assistant-ui/react`, `sileo`, `lucide-react`, `react-hook-form`, `@hookform/resolvers`, `@tanstack/react-table`, `recharts`, `next-themes` |
| db | `prisma@7` (dev), `@prisma/client@7`, `@prisma/adapter-pg@7`, `pg`, `dotenv`, `bcryptjs`, `zod@4` |
| core | `bcryptjs`, `qrcode`, `arctic@3`, `nodemailer` (+ types) |
| ai | `ai@7`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google`, `@ai-sdk/openai-compatible` |

Workspace deps use `"*"`. Run a script: `npm run dev -w web`; a binary: `npm exec -w @shop/db -- prisma generate`.

### 1.1 UI base: Kiranism template for every area
[Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) — MIT, Next 16 + React 19 + Tailwind 4 + shadcn (**base-nova style = Base UI primitives: use the `render` prop, never `asChild`**).
- **Keep & reuse:** sidebar shell (`components/ui/sidebar`), header, breadcrumbs, theme toggle, data-table, chart, carousel (`components/ui/carousel`), card, sheet, input-otp, nav-config pattern.
- **Three shells, one template:** `(store)` storefront shell (§1.2 layout), `/admin` shell, `/dashboard` shell. Each has its own nav config.
- **Remove:** Clerk, Sentry, kanban, chat demo, react-query demo, demo product/user pages (C.2 step 3).
- **No CommerCN, no other block libraries.** Auth pages adapt `components/blocks/auth/{login-form,signup-form}.tsx` (shadcn login-03/signup-03). OTP input = `components/ui/input-otp`.

| Library | Use for | Rule |
|---|---|---|
| Template components | All UI | Reuse; don't rebuild |
| **Sileo** | All toasts | `<Toaster position="top-right" />` once in root layout; `sileo.success({ title })`, `sileo.error({ title, description })` |
| **assistant-ui** | All AI chat UIs | LocalRuntime adapter to our endpoints (§6) |
| **lucide-react** | All icons | Only icon set in new code; **no emoji** |
| **react-hook-form** + zod | Staff forms | Schemas from `@shop/core/client` |
| **Recharts** | Charts | Template chart cards; max 2 per page |
| **next-themes** | Light/dark | Default **light** |

### 1.2 Design — MINIMAL style + storefront layout
**Style (all pages):** shadcn neutral/zinc, white background, light default (dark via toggle). **One accent:** main store `#2563eb`; reseller store = `primaryColor` exposed as CSS var `--brand` (primary buttons, links, active nav, focus rings). Template font. Body 14–16px, page title 24px, section 18px, max 2 weights (400/600). 1px borders, `rounded-lg`, no heavy shadows, **no gradients, no glow, no decorative animation**. lucide icons 16–18px. Empty states = one muted line + one button. Feedback = Sileo toasts + skeletons.

**Storefront layout (`app/(store)/layout.tsx`, any store host)** — built on the template's `SidebarProvider` shell:
```
┌──────────┬───────────────────────────────────────────────┬───────────────┐
│ LOGO     │ [search games (ml, ff, pubg)]   [orders] (avatar) Name ▾      │
│ Home     │ ┌── Banner slider (carousel, dots) ─────────┐  │  AI panel     │
│ Games    │ │ title · subtitle · [button]   [image]      │  │  (only when   │
│ My orders│ └───────────────────────────────────────────┘  │   opened)     │
│ About    │ Game categories   [Popular][Mobile][PC][Vouchers]              │
│ Contact  │ [img][img][img][img][img]  name + tagline under each tile      │
│          │ ...                                                            │
│ ┌──────┐ │                                            (bot) Ask AI  ←FAB  │
│ │Become│ │                                                               │
│ │reseller (main store only)                                              │
├──────────┴───────────────────────────────────────────────────────────────┤
│ © Store · Terms · Privacy · (send) Telegram/WhatsApp · (phone) Phone      [KHQR][ABA][ACLEDA][Wing] │  ← ONE row
└──────────────────────────────────────────────────────────────────────────┘
```
- **Left sidebar** (template `Sidebar`, collapses to a sheet on mobile): logo or store-name mark, nav Home / Games / My orders / About / Contact (lucide `House`, `Gamepad2`, `ReceiptText`, `Info`, `Headset`). **Main store only:** bottom card "Become a reseller" (lucide `Store`) → §4.13.
- **Top bar:** search (lucide `Search`, matches name + aliases), orders icon button, avatar + name dropdown (Account, Log out) or "Log in".
- **Banner slider:** template `carousel`, auto-advance off, dots. Card = text left (title, subtitle, outline button → store base + `linkUrl`) + image right. **No banners on a reseller store → show its logo (contain) in the same card; no logo → a tile with the store name in `--brand`.**
- **Category chips:** Popular · Mobile · PC · Vouchers. Grid `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` (the grid does not change when the chat panel opens). **Game tile** = square image (`object-cover`, rounded-lg, 1px border; fallback = neutral initials tile) + name + `tagline` (muted).
- **AI chat — closed by default:** floating pill button bottom-right, lucide `Bot` + "Ask AI". Click → a docked right panel (desktop ≥ lg: third column 360px; mobile: full-height `Sheet`). Panel header: `Bot` icon, "AI Assistant", online dot, "English / ខ្មែរ", close `X`. Closing restores the FAB. Logged out → panel says "Log in to chat" + button.
- **Footer = ONE row:** `© {store name}` · Terms · Privacy · lucide `Send` + `contactTelegram` · lucide `Phone` + `contactPhone` · payment badges (text chips) right-aligned. Hide a contact item if empty. Reseller stores show the reseller's contact values.
- **Game page / checkout / orders / account / auth** render inside the same shell (center column, `max-w-3xl`). Mobile: sticky bottom Buy bar on the game page.

**Admin/dashboard:** template sidebar shell, simple tables, ≤ 2 charts per page. `/admin` IS the overview page; `/dashboard` IS the reseller overview.

**Template code vs new code:** *new* code uses lucide-react only. Existing template components (`components/ui/*`, `components/data-table/*`, `components/icons.tsx`, `ui/input-otp`) may keep their `@tabler` imports — don't rewrite them. Forms in new code: **react-hook-form + zod**; the template's TanStack Form helpers (`lib/form.ts`, `components/forms/**`) stay unused.

Rules:
- **Web and worker never talk over HTTP.** Both import `@shop/core`.
- Emails go through the `Notification` outbox; the worker sends every 5 s.
- Next 16: `src/proxy.ts` exporting `function proxy()` (NOT `middleware.ts`). Host parsing only, no DB.
- Next 15+: `headers()`, `cookies()`, `params`, `searchParams` are async.
- Money: Prisma `Decimal` in DB, `Prisma.Decimal` math, **string** in JSON. USD only.
- Images: render game/banner images with a plain `<img>` (no `next/image` remote config needed) and an `onError` fallback to the initials tile.

---

## 2. Hosts, tenancy, sessions
`resolveHost(host)` (Part F.3):
- `localhost:3000`, `127.0.0.1:3000`, private LAN IPs, or `ROOT_DOMAIN` → `{ kind: "main" }`
- `<slug>.localhost:3000` or `<slug>.<ROOT_DOMAIN>` → `{ kind: "store", slug }`
- anything else → `{ kind: "invalid" }` (fail closed)

**Path-based stores (public single domain, B.5):** on the main host, `/s/<slug>/<rest>` is reseller store `<slug>` — `proxy.ts` validates the slug (`parseStorePath`, F.3), sets `x-store-slug: <slug>` + `x-store-base: /s/<slug>` and **rewrites** the request to `/<rest>`. So the SAME pages and API routes serve both forms: `demo.localhost:3000/game/mlbb` = `localhost:3000/s/demo/game/mlbb` = `https://fancy-affiliate-canon.ngrok-free.dev/s/demo/game/mlbb`. There is no `app/s/` folder.
- **Store base** = `""` (main store, subdomain stores) or `/s/<slug>`. Server: `getStoreBase()` / `storeHref(path)` (F.11a). Client: `<StoreBaseProvider base>` in StoreShell + `useStorePath()` (F.11e). API calls: `fetcher` adds the base to `/api/…` automatically (F.11c). Paths in `next=` params, banner `linkUrl` and AI chips are **store-relative** (`/game/mlbb`); add the base when rendering/navigating. Active-nav matching: `stripStoreBase(base, pathname)` (don't rely on `usePathname()` alone).
- **Public store URL** (emails, dashboard, Google SSO return): `storeBaseUrl(slug, PUBLIC_WEB_URL)` (F.3) → main = origin, reseller = `origin/s/<slug>`.

`proxy.ts` (Part F.9) always overwrites `x-store-slug` / `x-store-base` and returns 404 on reseller stores (subdomain **or** `/s/<slug>/…`) for `/admin`, `/dashboard`, `/staff`, `/reseller`, `/pay`, `/api/{admin,reseller,auth,oauth,pay}`. Pages call `getCurrentStore()`; store `PENDING_PAYMENT`/`SUSPENDED`/`CLOSING`/`CLOSED`/missing → "Store unavailable".

Subdomain rule: `^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$`. Reserved: `www, admin, api, app, main, mail, dashboard, static, assets, pay, staff, root, support, help`.

### Sessions (jose JWT, httpOnly, SameSite=Lax, 7 days, `JWT_SECRET`) — Part F.10
- Staff cookie `sid` (main host): `{ sub: userId, role, storeId? }`; guards re-check the user in the DB.
- Customer cookie **`cid_<slug>`** (one per store — path stores share one host, so the name keeps them apart; host-only): `{ sub: customerId, storeId }`; must equal the current store.
- **Never** take ids from request bodies.

---

## 3. Data model — Part F.1 (`packages/db/prisma/schema.prisma`, paste verbatim)
Prisma 7 notes: enums **one value per line** (single-line `enum X { A B }` is rejected); generator `prisma-client`; URL lives in `prisma.config.ts`.

v2 additions vs v1: `Game.tagline`, `Store.contactTelegram`, `Store.contactPhone`, model `Banner` (per store, cascade delete).

### Seed (`packages/db/prisma/seed.ts` = Part F.2) — demo data, not real
- Reads **`seed-data/catalog.json`** (validated with zod): 18 games (+ `tagline`, `imageUrl`, aliases, presets), 71 packages, 3 main-store banners.
- Settings row; admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`; main store (`slug "main"`, ACTIVE, demo contact numbers).
- **Demo accounts (password = `ADMIN_PASSWORD` for the admin, `DEMO_PASSWORD` for the others, both default `sethadmin`; every seed run re-applies them):** admin `ahboy5518@gmail.com` (= `ADMIN_EMAIL`/`ADMIN_PASSWORD`), reseller `ahboy5519@gmail.com`, customer `ahboy551819@gmail.com` (seeded in BOTH the main store and `demo`, since customers are per store). Admin can never log in with Google (§4.11).
- Demo reseller `ahboy5519@gmail.com`, store `demo` "Demo Gaming Store", ACTIVE, deposit $5.00 (one DEPOSIT ledger entry), earnings $0.00, prices = base +10% half-up 2 dp, no banners (shows the logo/name fallback).
- Re-runnable (upserts by unique keys / deterministic ids).
- Image URLs in the JSON point to official store icons/screenshots (trademarks of their owners — local demo only; README must say so). Admin can change every `imageUrl` later.

---

## 4. Business rules & flows
(§4.3, §4.5 and §4.9 were removed in v2; the other numbers are kept so every § reference stays valid.)

### 4.1 Prices
- Main store price = `Product.basePrice`; profit 0; main store has **no wallet**.
- Reseller price = `StoreProductPrice.price`, else `basePrice × (1 + defaultMarkupPercent/100)` rounded half-up 2 dp.
- On set: `basePrice ≤ price ≤ basePrice × (1 + maxMarkupPercent/100)` else `PRICE_OUT_OF_RANGE`.
- Customers never see `basePrice` or `profit`.

### 4.2 Customer buys (any store)
1. Store host → catalog (store prices + branding).
2. Game → package → fields of the game's **input preset** (§4.10), validated server-side by the same preset schema. Vouchers skip.
3. Must be logged in as a customer of **this store**.
4. `POST /api/orders` → `Order(PENDING_PAYMENT)` + `Payment(ORDER, PENDING, +10 min)` with snapshot prices.
5. `/checkout/[code]`: QR (PNG data URL of `PUBLIC_PAY_BASE_URL/pay/demo/<token>`), amount, countdown, **"Simulate scan (demo)"** (opens pay URL in a new tab). Polls `GET /api/payments/[id]/status` every 2 s.
6. `/pay/demo/[token]` (main host): merchant name, amount, order code; client JS auto-POSTs `/api/pay/demo/[token]/confirm` once on mount.
7. `confirmDemoPayment(token)` — transactional + idempotent (conditional `updateMany` PENDING & not expired); order → PAID; `ORDER_PAID` email in the same tx.
8. Worker (3 s, `DEMO_AUTO_DELIVER=true`): PAID older than 5 s → PROCESSING → DELIVERED; `playerId === "00000"` → FAILED "Invalid player ID". Vouchers get a fake `DEMO-XXXX-XXXX-XXXX` code.
9. `markDelivered` (one tx): conditional claim `updateMany({ id, status in [PAID, PROCESSING] } → DELIVERED)` must return count 1 (this guarantees "credit once"); then reseller + profit > 0 → `LedgerEntry(PROFIT, EARNINGS, +profit, refId=orderId)` + earnings increment. `@@unique([type, refId])` is only a backstop — a P2002 inside a Postgres transaction aborts it, so never "catch and continue" inside the tx. Emails `ORDER_DELIVERED` (+voucher), `NEW_SALE` if `notifyEachSale`.
10. `markFailed` → FAILED + reason; emails `ORDER_FAILED_ADMIN`, `ORDER_FAILED`. No profit. Admin refunds outside → `markRefunded` → REFUNDED.
11. Expiry worker (30 s): PENDING payments past expiry → EXPIRED, orders → EXPIRED.

### 4.4 Reseller registration (web)
1. `/reseller/register` (main host): **[Continue with Google]** or name, email, password, phone, store name, subdomain (live check `GET /api/reseller/check-slug`).
   - Email path → OTP → `/reseller/register/verify` → only then step 2. Verify order: check the code → run step 2 → only then mark the code used. If step 2 fails (`SLUG_TAKEN` / `EMAIL_TAKEN`, e.g. the subdomain was taken during the 10 min), the code is NOT used up and the verify page shows the error + a link back to `/reseller/register` to choose another subdomain. (The unique `User.email` stops a double submit from creating two accounts.)
   - Google path → form asks only phone, store name, subdomain (name/email from the signed Google cookie).
2. `registerReseller` (one tx): User(RESELLER), Store(PENDING_PAYMENT), Wallet(0,0), Payment(RESELLER_DEPOSIT, Settings.resellerDeposit, +30 min). Sets `sid`.
3. `/reseller/pending`: $5 QR + Simulate scan + poll; "New QR" when expired.
4. On confirm: store ACTIVE, depositBalance +5 with `LedgerEntry(DEPOSIT, DEPOSIT, refId=paymentId)`; emails `NEW_RESELLER` (admin), `STORE_LIVE` (reseller). A deposit for a store not in PENDING_PAYMENT rolls back (no double credit).
5. Redirect `/dashboard` with banner "Your store is live at <storeBaseUrl(slug)>" (e.g. `https://fancy-affiliate-canon.ngrok-free.dev/s/<slug>`; locally also `http://<slug>.localhost:3000`).

### 4.6 Reseller dashboard (`/dashboard`, RESELLER, main host)
- **Overview**: store URL, status, Wallet + Earnings, today/7-day sales & profit, recent orders, sales chart.
- **Branding**: name, logo URL, primary color, welcome text (subdomain fixed).
- **Banners** (§4.12): list/add/edit/delete/reorder own banners.
- **Contact** (§4.12): Telegram/WhatsApp + phone shown in the store footer.
- **Prices**: base, their price (editable), profit, min/max; bulk save; `PRICE_OUT_OF_RANGE` errors.
- **Settings** (`/dashboard/settings`): "Email me on every sale" (notifyEachSale).
- **Orders**: list with status filter.
- **Wallet** — two cards, **no top-up anywhere**: Wallet $5 deposit (not withdrawable while ACTIVE); Earnings + **[Withdraw]** (≥ minWithdrawal, ≤ earnings; ABA/ACLEDA/Wing/KHQR) debited immediately; admin reject → reversal; ledger with account column; **Close store** (type the subdomain) → CLOSING + DEPOSIT withdrawal (+debit); admin paid → CLOSED; admin reject → reversal + ACTIVE. Earnings withdrawable after closing (dashboard read-only + withdraw).
- **AI assistant** page (reseller AI).

### 4.7 Admin (`/admin`, ADMIN, main host)
Overview; Catalog (games CRUD incl. category, preset, popular, aliases, currency name, **tagline**, **image URL** with preview; products CRUD); **Banners** (main store, §4.12); **Contact** (main store footer); Orders (Deliver / Fail reason / Refund); Resellers (Suspend / Activate); Withdrawals (source badge; Mark paid / Reject note); Settings; AI logs (last 100, flagged filter); AI assistant.

### 4.8 Store suspension
SUSPENDED / CLOSING / CLOSED → "Store unavailable", no new orders. Balances untouched except the deposit-refund flow.

### 4.10 Games, input presets — Part F.4 (`presets.ts`)
| Preset | Fields | Validation | Display |
|---|---|---|---|
| `PLAYER_ID` | Player ID | `^\d{4,15}$` | `12345678` |
| `PLAYER_ID_ZONE` | Player ID, Zone ID | `^\d{4,15}$`, `^\d{1,6}$` | `12345678 (1234)` |
| `UID_SERVER` | UID, Server (Asia, America, Europe, TW/HK/MO) | `^\d{9,10}$` | `812345678 · Asia` |
| `RIOT_ID` | Riot ID `Name#TAG` | `^.{3,16}#[A-Za-z0-9]{2,5}$` | `Player#SEA1` |
| `NONE` | — | — | `Gift card` |

Search matches name + aliases; AI/fast path uses aliases ("price ml" → MLBB).

### 4.11 Authentication — Google (required) + email OTP
**Who:** customers (every store) and resellers: Google or email + password. Admin: email + password only.
- **Email signup:** form → `startEmailSignup` (password hashed into `EmailOtp.payload`, code sent by Gmail) → verify page → `verifyEmailSignup` creates the account + logs in (account first, then the code is marked used — a failed create never burns the code, §4.4). Later logins: password only. **Forgot password:** OTP + new password.
- **OTP rules:** 6 digits, 10 min, 5 wrong attempts, resend after 60 s, ≤ 5 codes/email/hour, stored as `sha256(code + JWT_SECRET)`, single use; forgot-password never reveals whether an email exists.
- **Mail:** nodemailer, `smtp.gmail.com:465` secure, `SMTP_USER` + `SMTP_APP_PASSWORD`; From name = store name (reseller stores) or shop name; minimal plain text + simple HTML (escape every value).
- **Google (arctic 3, PKCE):** one callback on the main host: `PUBLIC_WEB_URL/api/oauth/google/callback`.
  1. `GET /api/oauth/google/start?kind=customer|reseller&store=<slug>&next=<store-relative path>` — the button is an **absolute** link to `PUBLIC_WEB_URL/api/oauth/google/start…` (plain `<a>`; the state cookie must be set on the callback's host) → state + codeVerifier in a 10-min signed httpOnly cookie → Google (`openid email profile`, `prompt=select_account`).
  2. Callback: check state, `validateAuthorizationCode`, `decodeIdToken`, require `email_verified === true`.
  3. customer → find/link/create Customer in that store → `LinkToken(SSO_LOGIN, 60 s)` → redirect `<storeBaseUrl(slug)>/auth/sso?token=…&next=…` (e.g. `…/s/demo/auth/sso`) → sets the store's `cid_<slug>` → navigates to the base + `next`.
  4. reseller → existing RESELLER (googleSub or email) → staff session → `/dashboard` (or `/reseller/pending`); none → signed `g_signup` cookie → `/reseller/register?google=1`.
  5. Google never gives a **staff** session to an admin: `kind=reseller` with an email equal to `ADMIN_EMAIL` (or any ADMIN user) is refused. Customers are separate accounts: `kind=customer` works with any verified Google email — including the admin's address — on the main store or any store; it logs in a **Customer** of that store, never staff. (Email + password customer login works the same way.)
  6. Any callback failure → customer: `<storeBaseUrl(slug)>/login?error=google`; reseller: `/staff/login?error=google` (both pages show a short message).
- **OTP scope:** every OTP call passes `OtpScope` (F.6): customer routes `{ purpose, storeId }`, reseller signup `{ purpose: "RESELLER_SIGNUP" }`, staff reset `{ purpose: "PASSWORD_RESET", staff: true }` — a code from another store/flow is `OTP_INVALID`. `startPasswordReset` always returns an `otpId` (decoy when unknown).
- **Printing:** `DEV_PRINT_OTP=true` (local debugging only) prints emails instead of sending; this run keeps it `false` — Gmail is required.

### 4.12 Banners & contact (NEW)
- **Banner** = per store: title, subtitle?, imageUrl (https URL or /path), linkUrl? (local path only), buttonText?, sortOrder, active.
- Admin manages **main-store** banners and contact (`/admin/banners`, `/admin/settings` contact card). A reseller manages **their own** banners and contact (`/dashboard/banners`, `/dashboard/contact`); store id always from the session.
- Storefront shows active banners by sortOrder. **None on a reseller store → logo card; no logo → store-name tile** (§1.2). Main store with none → hide the slider.
- Footer shows `contactTelegram` / `contactPhone` of the current store (hidden when empty).

### 4.13 Customer → reseller upgrade (NEW, main store only)
- Entry points: sidebar card "Become a reseller" and Account page button — **main store only**, never on reseller stores.
- Logged out → `/login?next=/reseller/upgrade`. Logged in (main-store customer) → `/reseller/upgrade` (main host page).
- Form: name + email shown read-only (from the customer); fields **phone, store name, subdomain** (live check); **password** required only if the customer has no Google link (Google-linked → reseller gets the same `googleSub`, password optional).
- `upgradeCustomerToReseller(customerId, input)` (one tx via `registerReseller`): `User(RESELLER, same email, emailVerifiedAt = now, googleSub?)` + Store(PENDING_PAYMENT) + Wallet + deposit Payment. **No new OTP** (email already verified). Email already used by a User → `EMAIL_TAKEN` "Log in at /staff/login". Customer account + history unchanged.
- Then set staff session → `/reseller/pending` ($5 QR) → same activation as §4.4.

---

## 5. `@shop/core` contract — Part F.5 (types) + F.6 (signatures)
All functions live in `packages/core/src/*.ts`, exported from `src/index.ts`; `src/client.ts` is the browser-safe entry (errors, types, schemas, presets, tenant). Throw `AppError` for expected errors. DTOs serialize money as strings. **F.6 is the complete list** — implement every signature exactly (bodies start as `NOT_IMPLEMENTED` stubs pasted in P2).

---

## 6. Web routes (apps/web)

### Pages
| Path | Host | Owner |
|---|---|---|
| `/` catalog, `/game/[slug]`, `/about`, `/contact` + store layout (StoreShell) | any store | WP6 |
| `/checkout/[code]`, `/orders`, `/account`, `/login`, `/register`, `/register/verify`, `/forgot-password`, `/auth/sso` | any store | WP7 |
| `/pay/demo/[token]` | main | WP7 |
| AI chat (ChatDock FAB + dock panel, ChatPanel) | any store / staff pages | WP8 |
| `/staff/login`, `/staff/forgot-password`, `/reseller/register`, `/reseller/register/verify`, `/reseller/pending`, `/reseller/upgrade` | main | WP10 |
| `/admin/**` (overview, catalog, banners, orders, resellers, withdrawals, settings (+contact), ai-logs, assistant) + staff shell | main | WP9 |
| `/dashboard/**` (overview, branding, banners, contact, prices, orders, wallet, settings, assistant) | main | WP10 |

### API (route handlers, JSON, zod-validated, errors → `{ error: { code, message } }`)
Customer/public — WP6 (store, catalog, banners), WP7 (customer, orders, payments, pay, otp), WP8 (ai):
- `GET /api/store` · `GET /api/catalog` · `GET /api/banners` (current store, active)
- `POST /api/customer/register` (starts OTP) · `POST /api/customer/register/verify` · `POST /api/customer/login` · `POST /api/customer/logout` · `GET /api/customer/me` · `POST /api/customer/sso` · `POST /api/otp/resend` · `POST /api/customer/password/forgot` · `POST /api/customer/password/reset`
- `GET /api/customer/account` · `POST /api/customer/password` (Google-only customers add a password)
- `POST /api/orders` · `GET /api/orders` · `GET /api/orders/[code]` · `GET /api/payments/[id]/status` · `POST /api/pay/demo/[token]/confirm`
- `POST /api/ai/chat` `{ message }` → `{ reply, pendingActions, quickReplies }` · `POST /api/ai/actions/[id]` `{ decision }` → `{ ok, message, attachments? }`

Staff — WP10 (auth, oauth, reseller), WP9 (admin):
- `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/password/forgot` · `POST /api/auth/password/reset`
- `GET /api/oauth/google/start` · `GET /api/oauth/google/callback`
- `GET /api/reseller/check-slug` · `POST /api/reseller/register` · `POST /api/reseller/register/verify` · `POST /api/reseller/register/resend` · `POST /api/reseller/register/complete` (Google) · **`POST /api/reseller/upgrade`** (requires main-store customer session) · `POST /api/reseller/deposit-payment` · `GET /api/reseller/deposit-status`
- `GET /api/reseller/overview` · `PATCH /api/reseller/branding` · **`GET|POST /api/reseller/banners` · `PATCH|DELETE /api/reseller/banners/[id]` · `PATCH /api/reseller/contact`** · `GET|PUT /api/reseller/prices` · `PATCH /api/reseller/settings` · `GET /api/reseller/orders` · `GET /api/reseller/wallet` · `GET|POST /api/reseller/withdrawals` · `POST /api/reseller/close-store` · `POST /api/reseller/ai/chat` · `POST /api/reseller/ai/actions/[id]`
- `GET /api/admin/overview` · `GET|POST /api/admin/games` · `PATCH /api/admin/games/[id]` · `POST /api/admin/products` · `PATCH /api/admin/products/[id]` · **`GET|POST /api/admin/banners` · `PATCH|DELETE /api/admin/banners/[id]` · `PATCH /api/admin/contact`** · `GET /api/admin/orders` · `POST /api/admin/orders/[id]/(deliver|fail|refund)` · `GET /api/admin/resellers` · `PATCH /api/admin/resellers/[id]` · `GET /api/admin/withdrawals` · `POST /api/admin/withdrawals/[id]/(paid|reject)` · `GET|PATCH /api/admin/settings` · `GET /api/admin/ai-logs` · `POST /api/admin/ai/chat` · `POST /api/admin/ai/actions/[id]`

Extra pages: `/games` (all games grid + search), `/terms`, `/privacy` (short static text) — WP6. Game page accepts `?package=<productId>` to preselect a package (used by AI `buy:` chips and "Buy again"). No delete endpoints for games/products — deactivate instead.

Every admin route starts with `await requireAdmin()`; every reseller route with `requireReseller()` (writes: `requireWritableReseller()` = store ACTIVE, except withdrawals); every customer route with `requireStore()` + `requireCustomer(store)`.

### Shared UI contract — AI chat (assistant-ui, LocalRuntime)
WP8 builds `src/components/chat/`:
```ts
type ChatPanelProps = {
  chatEndpoint: string;                       // "/api/ai/chat" | "/api/admin/ai/chat" | "/api/reseller/ai/chat"
  actionEndpoint: (id: string) => string;
  title: string;
  welcome?: string;
  suggestions?: { label: string; prompt: string }[];
  variant?: "dock" | "page";                  // dock = storefront right panel (opened from the FAB); page = admin/dashboard assistant page
};
```
- `adapter.ts`: `makeShopAdapter(endpoint): ChatModelAdapter` — sends only the last user text; returns a text part + one **complete** tool-call part `approval` per pending action (`args: { actionId, summary }`, `result` set so the thread never waits for "requires-action") + one `quick_replies` part.
- `tool-ui.tsx`: register tools with the assistant-ui 0.15 toolkit API (§13 — no need to re-check: `makeAssistantToolUI` is deprecated → `AuiConfig({ tools: Tools({ toolkit }) })` on `AssistantRuntimeProvider`), `display: "standalone"`.
  - `approval` → card: summary + **Approve / Cancel** (lucide `Check`, `X`) → POST actionEndpoint. When `attachments.paymentId` exists, the card becomes a **live payment card**: QR image (`data:image/` only), amount, order code, **countdown to `expiresAt`**, and **polls `GET /api/payments/[paymentId]/status` every 2 s while mounted** (one request at a time, stop on final state/unmount): Waiting for payment → Paid, delivering… → Delivered (voucher code from `GET /api/orders/[code]`) / Failed (refund note) / Expired ("Buy again"). Buttons "Open payment page" (new tab, absolute `payUrl`) and "View order" (`useStorePath()("/checkout/<code>")`).
  - `quick_replies` → outline chips; `buy:<productId>` → `/?product=<id>` (home redirects to the game page with that package selected), `menu:orders|account|games|pay|refund|help`, `ask:<text>` → send as message. Every chip/button path goes through `useStorePath()` (works at `/s/<slug>`); staff pages have no StoreBaseProvider → base `""`.
- `ChatDock.tsx` (storefront): FAB (lucide `Bot` + "Ask AI") + dock panel/Sheet; closed by default; runtime lives outside the panel so the conversation survives closing.
- Thread component path after `assistant-ui add thread`: `@/components/assistant-ui/elements/thread.aui` (markdown: `elements/markdown-text`). Remove its Reload/Edit/Export/attach actions (server owns history). Never `dangerouslySetInnerHTML`.

---

## 7. Worker + email notifications (apps/worker)
### 7.1 Process
`apps/worker/src/index.ts` (tsx), imports `@shop/core`. Jobs via `every(name, ms, fn)` (skip a tick if the previous run is still going): `processDemoDeliveries` 3 s (only if `DEMO_AUTO_DELIVER`), `expireStale` 30 s, `sendPendingEmails` 5 s (max 20, 5 attempts). Graceful SIGINT/SIGTERM (stop timers, wait ≤ 10 s, `prisma.$disconnect()`). One log line per job error; never bodies/codes/secrets. `src/preview-emails.ts` prints every template from `EMAIL_SAMPLES` (never sends).

### 7.2 Emails (plain text + simple HTML, store-branded, every value HTML-escaped)
| Type | To | When | Content |
|---|---|---|---|
| `OTP_CODE` | user | signup / forgot | sent **directly** (not outbox): code, expires 10 min |
| `ORDER_PAID` | customer | paid | code, package, amount, "delivering now" |
| `ORDER_DELIVERED` | customer | delivered | code, player (formatted) or **voucher code**, link to `/orders` |
| `ORDER_FAILED` | customer | failed | reason + "refund in progress" |
| `ORDER_FAILED_ADMIN` | admin | failed | "Refund needed" + details + `/admin/orders` |
| `NEW_RESELLER` | admin | deposit paid | reseller, slug |
| `STORE_LIVE` | reseller | deposit paid | store URL, dashboard link |
| `NEW_SALE` | reseller | delivered (if notifyEachSale) | "+$0.15 profit · ORD-…", earnings |
| `WITHDRAWAL_REQUESTED` | admin | withdrawal / store close | amount, source, reseller, `/admin/withdrawals` |
| `WITHDRAWAL_PAID` / `WITHDRAWAL_REJECTED` | reseller | admin decision | amount, source, note |
| `STORE_CLOSED` | reseller | deposit refund paid | confirmation |
| `BROADCAST` | customers | AI broadcast (approved) | subject + text |
| `HELP_REQUEST` | admin (main store) / store owner (reseller store) | AI `request_human_help` | customer label, store, message |

`notify()` data keys per type = `EMAIL_DATA_KEYS` in F.5b (types.ts) — callers must pass exactly those keys.

Links in emails are absolute: store pages (`ordersUrl`, `storeUrl`) = `storeBaseUrl(store.slug, PUBLIC_WEB_URL)` + path; staff pages (`adminUrl`, `dashboardUrl`) = `PUBLIC_WEB_URL` + path. Admin address = `ADMIN_NOTIFY_EMAIL`. White-label: reseller-store customer emails use the store name and never mention the platform; sending address is always `SMTP_USER`. Templates in `packages/core/src/emails.ts` (`EMAIL_TEMPLATES`, `renderEmail`, `EMAIL_SAMPLES`).

---

## 8. AI harness (`@shop/ai`)
### Public API (Part F.7)
`chat({ actor, message })` → `{ reply, pendingActions, quickReplies, flagged, source: "fastpath" | "model" | "fallback" }`
`decideAction({ actor, actionId, decision })` → `{ ok, message, attachments?: { qrDataUrl?, payUrl?, orderCode?, paymentId?, expiresAt?, amount? } }` — `create_order` approval returns all six so the chat card can show live status.

### Process (one message)
1. Route: session → actor (never from the message); zod `{ message }`.
2. Sanitize: ≤ 1000 chars, strip control + zero-width chars; injection regex ("ignore (all|previous) instructions", "system prompt", "you are now", "developer mode", "reveal", "<script", "BEGIN PROMPT", fake `<user_message>`/`<system>` tags) → `flagged = true` (still answered; visible in `/admin/ai-logs`).
3. Rate limit: 10 chat messages/min/actor, enforced HERE in the harness (count recent AiLog rows; rate-limited turns are not logged). The chat routes add no second limit; only the AI **action** routes use `rateLimit` (20/min/actor, §9).
4. **Fast path first** (no model): EN + Khmer keywords — order code `ORD-[A-Z0-9]{6}` (own orders only), refund/failed, price/how much/តម្លៃ/ថ្លៃ + alias (package list + buy buttons), how to pay/KHQR/បង់, my orders/ការបញ្ជាទិញ, hi/hello/សួស្តី/menu; staff: today/sales/ថ្ងៃនេះ, wallet. Log `AiLog` with `{ fastpath: name }`.
5. No `AI_API_KEY` → "Please use the buttons below" + menu (source fallback; Khmer line when the user wrote Khmer).
6. Model: `generateText` with the fixed system prompt (passed as `instructions` if `system` is deprecated in the installed ai@7), last 10 messages, user text wrapped in `<user_message>`, tools per role, `stopWhen: stepCountIs(3)` customer / `5` staff, `maxOutputTokens` 400/800, `temperature 0.3`, 20 s timeout, `maxRetries: 1`, Anthropic `cacheControl` on the fixed prompt.
7. Read tools run; **write tools only create a PendingAction (5 min) and return `{ status: "awaiting_user_approval", summary }`**.
8. Output: plain text ≤ 1500 chars, ≤ 3 validated quick replies; save AiConversation (last 20) + AiLog (input, toolCalls, output, flagged, source). Provider error → friendly reply + error code in AiLog (never the key).

### Approval (decideAction)
Reload PendingAction by id → actorType + actorId + storeId must match exactly (else "not found") → PENDING → not expired (else mark EXPIRED) → re-validate args with the same zod schema → conditional claim `updateMany(PENDING → APPROVED, expiresAt > now)` count 1 → run once → EXECUTED / FAILED with result. Reject → REJECTED.

### Safety rules
Allow-listed tools only; scope from ctx (tool schemas never contain storeId/customerId/userId, and never an **order** price — `propose_price` / `propose_base_price` set *list* prices, validated server-side); zod on every tool input; **money never moved by AI** (no payment/wallet/withdrawal/refund/delivery tools); prices from DB; no secrets, env values or other stores' data in context; no code execution, URL fetching or SQL; reply in the user's language; white-label store name.

### Tools
**Customer**: `list_games {category?, search?}`, `list_packages {gameSlug}`, `recommend_packages {gameSlug, budgetUsd}` (Decimal math), `my_orders {limit?}`, `order_status {code}` (read) · `create_order {productId, playerId?, zoneId?, server?}` (write → approval; validated by game preset) · `request_human_help {message}` (notify → `HELP_REQUEST` email) · `suggest_replies` (read; validates actions).
**Admin**: `sales_summary {range, storeSlug?}`, `top_products {range}`, `list_orders {status?, storeSlug?, limit?}`, `find_suspicious_orders`, `list_resellers {status?}`, `list_withdrawals {status?}` (read) · `propose_base_price {productId, newPrice}`, `propose_new_product {gameSlug, name, basePrice}`, `propose_toggle_product {productId, active}`, `propose_store_status {storeSlug, status: ACTIVE|SUSPENDED}` (never the main store), `propose_broadcast {subject, text}` (write).
**Reseller**: `sales_summary {range}`, `top_products {range}`, `list_orders {status?, limit?}`, `wallet_summary`, `list_my_prices` (read) · `propose_price {productId, price}` (min/max), `propose_branding`, `propose_broadcast` (write).
Broadcast = one `BROADCAST` Notification per customer of the scope (max 200).

---

## 9. Security checklist
bcryptjs cost 10; jose JWT httpOnly SameSite=Lax; every route zod + role guard + scope from session/host; POST/PUT/PATCH/DELETE require JSON + same-origin Origin; rate limits (in-memory, `rateLimit`): login 5/min/IP · register + OTP verify/resend + forgot/reset 10/min/IP · create order 10/min/customer · pay confirm 30/min/IP · AI chat 10/min/actor (harness, §8 step 3 — not in the route) · AI actions 20/min/actor (route) · upgrade + reseller register 5/min/IP; OTP rules (§4.11); OAuth PKCE + state + `email_verified`; SSO token 60 s single-use + store-bound; Google never admin; secrets only in `.env`; idempotent payment + ledger; no `dangerouslySetInnerHTML`; customers only see their own orders/payments; banner `linkUrl` local paths only; image URLs rendered via `<img>` only (never HTML); path stores: slug validated in the proxy, main-only prefixes 404 under `/s/<slug>`, one `cid_<slug>` cookie per store; public mode (B.5): production server, no `--host-header=rewrite`, changed demo passwords.

## 10. Environment — Part F.12 `.env.example` (single root `.env`).

## 11. Docker — Part F.12: `postgres` (host **5433**), `deps` / `web` / `worker` under profile `app`.

## 12. Out of scope
Telegram, in-app bell, tests/test agents/smoke scripts, CI, real Bakong KHQR, real top-up provider API, file uploads (images are URLs), KHR currency, i18n UI, deployment, Redis/queues.

---

## 13. Cheatsheet — known-good APIs and v1 lessons
- **Next 16 proxy** = `src/proxy.ts` `export function proxy(req)` (Part F.9). Async `params`: `{ params: Promise<{ slug: string }> }` → `const { slug } = await params`.
- **Route pattern:** `export const POST = handle(async (req) => { const store = await requireStore(); const s = await requireCustomer(store); const body = await parseJson(req, CreateOrderInput); return json(await createOrder(store.id, s.customerId, body)); });` — `handle`, `json`, `parseJson`, `parseQuery`, `rateLimit`, `clientIp` in Part F.11.
- **Cookies** can only be set in Route Handlers / Server Actions — `/auth/sso` page posts the token to `POST /api/customer/sso`.
- **Path stores (`/s/<slug>`):** the proxy rewrites, so a page never sees `/s/<slug>` in its route — read the base with `getStoreBase()` (server) / `useStoreBase()` (client). `redirect(await storeHref("/login?next=/orders"))`, `<Link href={href("/game/mlbb")}>` with `const href = useStorePath()`, `router.push(href(...))`. API: `apiGet("/api/orders")` (fetcher adds the base). Cross-store / main-host links: plain `<a>`.
- **Page pattern:** server component loads via `@shop/core` → plain props → one client component. No client fetching except polling and chat.
- **Prisma 7:** `prisma.config.ts` + `src/index.ts` (Part F.1). Enums one value per line. Import only from `@shop/db`. `Prisma.Decimal` for money. When an agent runs `prisma db push --accept-data-loss`, Prisma refuses — use `migrate dev`.
- **AI SDK 7:** `generateText({ model, instructions|system, messages, tools, stopWhen: stepCountIs(n), maxOutputTokens, temperature, abortSignal })`; `tool({ description, inputSchema: z.object(...), execute })`. No `maxSteps`, no `parameters:`.
- **assistant-ui 0.15:** `useLocalRuntime(adapter)`; Thread at `@/components/assistant-ui/elements/thread.aui`; tool UIs via toolkit (`AuiConfig`/`Tools`); return tool-call parts with `result` set (complete) or the composer locks; `useAui().thread.append(text)` to send chip text.
- **Sileo:** `import { Toaster, sileo } from "sileo"`, `import "sileo/styles.css"` in root layout.
- **Base UI (base-nova):** `render={<Link href=… />}` instead of `asChild`; link-buttons need `nativeButton={false}`.
- **Template chart:** `components/ui/chart.tsx` uses `dangerouslySetInnerHTML` for CSS vars → replace with `<style>{css}</style>` (strip `<>{};` from values) in P2.3.
- **Chart data:** money arrives as strings ("12.50"); Recharts needs numbers → map rows with `chartValue(row.revenue)` from `@/lib/client/format` (F.11d). `Number(row.revenue)` / `parseFloat(...)` on money fails `check:rules`.
- **TS target:** `apps/web` compiles workspace packages with target ES2017 → **no BigInt literals (`100n`)**; use `BigInt(100)`.
- **Never** paste raw U+2028/U+2029 characters into source (breaks parsing) — use `\u2028` escapes.
- **arctic 3.7** (npm marks it deprecated — it still works; keep it): `new Google(clientId, secret, redirectUri)`, `generateState()`, `generateCodeVerifier()`, `createAuthorizationURL(state, verifier, scopes)`, `validateAuthorizationCode(code, verifier)`, `decodeIdToken(tokens.idToken())`.
- **nodemailer:** `createTransport({ host, port, secure: true, auth })`; From `{ name, address: SMTP_USER }`; strip CR/LF from names.
- **Env loading:** web loads the root `.env` via `process.loadEnvFile` in `next.config.ts` (existing process env wins); worker uses `tsx --env-file=../../.env`; Prisma via `prisma.config.ts`.

---

# PART E — Work packages (Definition of Done)

§ numbers refer to Part D. The lead does P2.x during setup. **All 10 WPs start together at ≈ minute 5** (after the UI CLIs, so every file exists). Each WP may run its S-items as parallel sub-agents.

#### P2.1 Contracts (lead, paste during P1 step 4)
```
Paste verbatim: F.1 schema.prisma, prisma.config.ts, db src/index.ts · F.2 seed.ts · F.3 tenant.ts · F.4 presets.ts ·
F.5 errors.ts, types.ts, env.ts, client.ts, internal-types.ts, internal.ts · F.7 packages/ai/src/index.ts · F.8 worker stub ·
F.9 proxy.ts · F.10 lib/session.ts · F.11 lib/{store,api}.ts + lib/client/{fetcher,format,store-path}.ts(x) · F.12 package.json/tsconfig/root files · F.13 check-rules.mjs.
Create stubs from F.6: one file per module, exact signatures + one-line JSDoc + body `throw new Error("NOT_IMPLEMENTED")`
(except isStoreOpen, which is implemented); packages/core/src/index.ts per the F.6 header.
DoD: [ ] migrate + seed OK [ ] core/ai/worker typecheck 0 errors
```

#### P2.3 Web shell bits (lead, P1b)
```
OWN: apps/web/src/app/layout.tsx, components/layout/providers.tsx, next.config.ts, components/ui/chart.tsx (fix only)
(header.tsx cta-github line + lib/form.ts FileUploadField removal are done earlier, in P1 step 4, before the launch.)
- layout.tsx: template root layout WITHOUT its inline theme <script> (dangerouslySetInnerHTML), ThemeProvider defaultTheme "light" enableSystem={false},
  Sileo <Toaster position="top-right" /> + import "sileo/styles.css", NuqsAdapter, NextTopLoader, neutral metadata (stores set their own title).
- providers.tsx: ActiveThemeProvider + TooltipProvider (no React Query).
- next.config.ts: process.loadEnvFile(path.resolve(__dirname,"../../.env")) in try/catch; transpilePackages ["@shop/db","@shop/core","@shop/ai","geist"];
  serverExternalPackages ["pg","@prisma/adapter-pg"]; allowedDevOrigins ["*.localhost","*.nip.io","*.ngrok-free.dev","192.168.*.*","10.*.*.*","172.*.*.*"].
- chart.tsx: replace dangerouslySetInnerHTML with <style>{css}</style> (§13).
```

## Backend packages (WP1–WP5)

#### WP1 Core: catalog, content, email
```
Read §4.1, §4.10, §4.12, §7, §13, F.5, F.6. OWN: packages/core/src/{crypto,qr,settings,stores,catalog,banners,emails,notifications}.ts
Sub-agents: S1 crypto+qr+settings+stores | S2 catalog+banners | S3 emails+notifications
DoD: [ ] §4.1 prices (Decimal) + getCatalog filters + tagline + findGameByText (short aliases whole-word) [ ] adminListGames/adminGetGame/CRUD (only sent fields)
     [ ] banners CRUD scoped by storeId (≤ 10) [ ] updateStoreContact [ ] every §7.2 template + EMAIL_SAMPLES, HTML-escaped
     [ ] notify(n, tx?) white-label sender, skip when no email [ ] sendPendingEmails FOR UPDATE SKIP LOCKED, ≤ 20, attempts < 5
```

#### WP2 Core: accounts & auth
```
Read §4.11, §4.13 (account side), §9, §13, F.5, F.6. OWN: packages/core/src/{customers,staff,otp,auth,mail,oauth}.ts
Sub-agents: S1 customers+staff | S2 otp+mail | S3 auth+oauth
DoD: [ ] bcrypt logins with dummy-hash timing [ ] getCustomer store-scoped, savedIds, setCustomerPassword conditional
     [ ] OTP: 6 digits, sha256(code+JWT_SECRET), 10 min, 5 attempts, 60 s resend, 5/hour, single use, account only after verify, decoy ids
     [ ] verify order: check code → create account (customer / registerReseller) → mark code used; a create error (SLUG_TAKEN / EMAIL_TAKEN) leaves the code unused
     [ ] nodemailer Gmail 465 secure (prints only when DEV_PRINT_OTP=true) [ ] OtpScope checks on every OTP function [ ] signPayload/verifyPayload timing-safe
     [ ] arctic Google + PKCE + state + email_verified, SSO 60 s single-use store-bound, never a staff/admin session via Google (customer Google login allowed for any email, §4.11 step 5)
     [ ] customer SSO return + error redirect use storeBaseUrl(slug, PUBLIC_WEB_URL); `next` is store-relative and passed through safeNextPath
```

#### WP3 Core: money — resellers, wallet, orders, payments, reports
```
Read §4.1, §4.2, §4.4, §4.6–§4.8, §4.13, §9, §13, F.5, F.6. OWN: packages/core/src/{resellers,wallet,orders,payments,reports,ailogs}.ts
Sub-agents: S1 resellers (incl. upgradeCustomerToReseller) | S2 wallet | S3 orders+payments | S4 reports+ailogs
DoD: [ ] registerReseller one tx; upgrade = main-store customer, verified email, googleSub link, password rule, EMAIL_TAKEN/SLUG_TAKEN
     [ ] prices range Decimal, nothing saved on error [ ] withdrawals updateMany gte; close store; paid/reject conditional PENDING claim; every ledger entry has account; NO top-up
     [ ] createOrder preset validation + snapshot + profit 0 on main [ ] confirmDemoPayment idempotent + deposit rollback rule
     [ ] markDelivered PROFIT once via conditional status claim (not P2002 catching) [ ] "00000" → FAILED, fake voucher code, expireStale [ ] getPaymentStatus scope
     [ ] reports DELIVERED-only Decimal, salesByDay zero-filled, findSuspiciousOrders, listAiLogs [ ] all emails via notify(…, tx)
     [ ] store links in data (storeUrl, ordersUrl) = storeBaseUrl(slug, PUBLIC_WEB_URL) (§7.2)
```

#### WP4 AI harness
```
Read §8, §9, §13, F.7. OWN: packages/ai/src/** (keep F.7 exports; index.ts delegates to harness/approval)
FIRST (you): src/types.ts, src/provider.ts (getModel per AI_PROVIDER, clear error naming a missing var, never the key),
src/tools/registry.ts (defineTool {name, description, input, kind read|write|notify, run}; buildTools(actor, ctx, turn); write → PendingAction 5 min), src/tools/index.ts.
Sub-agents: S1 harness.ts + prompts.ts | S2 approval.ts | S3 tools/{customer,admin,reseller}.ts | S4 fastpath.ts + cache.ts + tools/suggest.ts
DoD: [ ] §8 process 1–8 [ ] approval checks + conditional claim; create_order attachments {qrDataUrl, payUrl, orderCode, paymentId, expiresAt, amount}
     [ ] exactly the §8 tools, scope from ctx, no money tools [ ] EN + Khmer fast path, 30 s cache, no BigInt literals [ ] typecheck 0
```

#### WP5 Worker + README
```
Read §4.2 (7–11), §7, A.6, P4 step 5. OWN: apps/worker/src/**, README.md. Do it yourself (no sub-agents needed).
DoD: [ ] loop.ts every(name, ms, fn) with {stop, idle}, skip overlapping ticks [ ] jobs (3 s if DEMO_AUTO_DELIVER, 30 s, 5 s) [ ] log.ts one-line, no secrets
     [ ] graceful SIGINT/SIGTERM (≤ 10 s, prisma.$disconnect) [ ] preview-emails.ts (never sends)
     [ ] README.md: setup, required .env keys (B), run commands, URLs + demo accounts, demo script (P4 step 5 list), Kiranism MIT credit, image trademark note
     [ ] README "Public access (ngrok)" section = B.5 + C.6 "Public" (env values, production commands, ngrok command, /s/<slug> store URLs, Google Console + Publish app, change passwords, no host-header rewrite)
```

## Web packages (WP6–WP10) — WP6 and WP9 publish their shells first (≤ 5 min); the UI CLI files already exist at launch

#### WP6 Storefront shell + catalog
```
Read §1.1, §1.2, §2, §4.1, §4.10, §4.12, §6. OWN: apps/web/src/app/(store)/{layout.tsx,page.tsx,games/**,game/**,about/**,contact/**,terms/**,privacy/**},
components/store/** EXCEPT components/store/{checkout,account,auth}/** (WP7), app/api/{store,catalog,banners}/**
FIRST (you, ≤ 5 min, others import it): StoreShell({ store, customer, isMain, base, children }) on the template SidebarProvider — wraps everything in <StoreBaseProvider base={base}> (F.11e; layout passes await getStoreBase()), sidebar nav, top bar, one-row footer,
--brand var, "Become a reseller" card on the main store only, renders <ChatDock storeName loggedIn welcome? /> from WP8 (import { ChatDock } from "@/components/chat/ChatDock" — until WP8 lands, that import is the only expected type error).
Sub-agents: S1 BannerSlider + catalog page + /games + chips + search + ?product redirect | S2 game page (?package preselect, PackageList, InputFields preset zod + saved-id prefill, BuyBar) | S3 about/contact/terms/privacy pages + api routes
DoD: [ ] §1.2 layout exactly [ ] banner fallback logo → name tile [ ] tiles image + tagline + initials fallback (<img onError>) [ ] store unavailable state [ ] lucide only
     [ ] every store link / redirect / ?product redirect is base-aware (works at /s/<slug>); active nav via stripStoreBase
```

#### WP7 Storefront checkout, account, customer auth
```
Read §4.2, §4.11, §4.13 (entry button), §6. OWN: apps/web/src/app/(store)/{checkout/**,orders/**,account/**,login/**,register/**,forgot-password/**},
app/pay/**, app/auth/**, app/api/{customer,orders,payments,pay,otp}/**, components/store/{checkout,account,auth}/**, components/blocks/auth/**
Pages render inside WP6's StoreShell via (store)/layout.tsx (don't edit it). WP7 owns components/blocks/auth/** (WP10 copies markup into its own components, never edits them). Failed Google login shows `?error=google` on /login.
Sub-agents: S1 checkout + pay page + api orders/payments/pay | S2 customer auth (login, register, OTP verify with ui/input-otp, forgot, /auth/sso + POST /api/customer/sso, Google button) | S3 orders list + account (+ "Become a reseller" button on main store → /reseller/upgrade)
DoD: [ ] QR + countdown + Simulate scan + 2 s polling, all states, voucher copy [ ] pay page main-only, confirm once [ ] Google start link [ ] OTP 60 s resend [ ] rate limits
     [ ] base-aware links + redirects (login?next=, checkout, orders, /auth/sso → base + next); Google button = absolute PUBLIC_WEB_URL start link; "Become a reseller" = plain <a>
```

#### WP8 AI chat UI
```
Read §6 "Shared UI contract", §8, §13 (assistant-ui). OWN: apps/web/src/components/chat/**, components/assistant-ui/** (restyle only), app/api/ai/**
Response types: AiChatResponse / AiDecisionResponse from @shop/core/client (never import @shop/ai in client code). Closing the dock HIDES the panel — keep the thread mounted so approval/payment state survives. "Buy again" → useStorePath()("/game/<gameSlug>?package=<productId>") (from GET /api/orders/[code]). The adapter + polling use apiGet/apiPost (never raw fetch) so /s/<slug> stores hit their own API.
Export exactly: ChatPanel (ChatPanelProps, §6) and ChatDock({ storeName, loggedIn, welcome? }) — FAB (lucide Bot "Ask AI") + dock panel (lg) / Sheet (mobile), closed by default.
Sub-agents: S1 adapter + ChatPanel + ChatDock + thread restyle | S2 tool UIs: approval card with live payment status, quick replies | S3 api/ai/chat (no route rate limit — the harness limits chat) + api/ai/actions/[id] (rateLimit 20/min/actor)
DoD: [ ] complete tool-call parts (result set) [ ] live card polls /api/payments/[id]/status every 2 s, countdown, stops on final state [ ] logged-out state [ ] page variant for staff
```

#### WP9 Staff shell + admin panel
```
Read §1.1, §1.2, §4.7, §4.12, §6. OWN: apps/web/src/components/layout/** (except providers.tsx), config/**, types/index.ts, hooks/{use-nav,use-breadcrumbs}.ts*,
components/{breadcrumbs,search-input}.tsx, components/kbar/**, components/themes/**, components/admin/**, app/admin/**, app/api/admin/**
FIRST (you, ≤ 5 min, WP10 imports these — exact props):
  components/layout/staff-shell.tsx  StaffShell({ area: "admin" | "reseller", title: string, user: { name: string; email: string }, banner?: ReactNode, children })
(template sidebar + header + breadcrumbs + theme toggle + Logout via POST /api/auth/logout), config/nav-config.ts (adminNav, resellerNav, lucide icons),
components/admin/{DataTable,StatCard,SalesChart,ConfirmDialog,StatusBadge,AssistantChat,BannerManager,ContactForm}.tsx
  DataTable<T>({ columns: ColumnDef<T>[], data: T[], searchKey?: string }) · StatCard({ label, value, hint?, icon? }) · SalesChart({ data: SalesDayRow[] }) (money → chartValue(), §13)
  ConfirmDialog({ trigger, title, description, confirmText, onConfirm(reason?: string), requireText?: string, withReason?: boolean }) · StatusBadge({ status: string })
  AssistantChat({ area: "admin" | "reseller" }) (wraps ChatPanel variant "page") · BannerManager({ endpoint }) · ContactForm({ endpoint, initial: ContactInput })
  (BannerManager, ContactForm, StaffShell and the wrappers are shared with WP10.) Also OWN components/{nav-*,modal/**,icons.tsx,user-avatar-profile.tsx} if present.
Sub-agents: S1 overview + settings (+ contact card) + ai-logs + assistant | S2 catalog (games: tagline, image URL preview; products) + banners | S3 orders + resellers + withdrawals
DoD: [ ] every /api/admin route starts with requireAdmin() [ ] app/admin/layout.tsx requireAdminPage() [ ] §4.7 complete [ ] lucide only
```

#### WP10 Reseller: staff auth, signup, upgrade, dashboard
```
Read §4.4, §4.6, §4.11, §4.12, §4.13, §6. OWN: apps/web/src/app/{staff,reseller,dashboard}/**, app/api/{auth,oauth,reseller}/**, components/dashboard/**
Uses WP9's StaffShell / admin wrappers (import; don't edit) and ChatPanel via WP9's AssistantChat (or `import { ChatPanel } from "@/components/chat/ChatPanel"`). After `verifyEmailSignup` (reseller) / `upgradeCustomerToReseller` / Google complete → `setStaffSession({ userId, role: "RESELLER", storeId })`. FIRST (you): app/dashboard/layout.tsx (requireResellerPage; PENDING_PAYMENT → /reseller/pending;
CLOSING/CLOSED/SUSPENDED → read-only banner), app/api/reseller/_lib/guard.ts requireWritableReseller().
Sub-agents: S1 staff login + forgot + api/auth/** + Google start/callback | S2 /reseller/register (+verify, Google complete) + /reseller/upgrade (§4.13) + /reseller/pending + check-slug/deposit APIs
            | S3 dashboard overview, branding, banners, contact, prices, settings | S4 dashboard orders, wallet (two cards, withdraw, close store), assistant
DoD: [ ] admin never via Google; safe redirects only [ ] upgrade requires main-store cid_main, read-only name/email, password only if no Google
     [ ] store URL everywhere (pending page, overview, live banner) = storeBaseUrl(slug, PUBLIC_WEB_URL), plain <a target="_blank">
     [ ] every reseller route uses requireReseller()/requireWritableReseller() [ ] prices cents math + PRICE_OUT_OF_RANGE [ ] NO top-up
```

#### P4 Integration (lead, ≈ minute 22)
```
1. Apply every "Requests" item from reports.
2. npm run typecheck · npm run check:rules (run these two in parallel) · npm run build. Fix everything with parallel fixer agents — one per group of failing files, each gets only its error list.
   Commit after each green gate, once no fixer is running (A.2a): "fix(p4): typecheck + check:rules clean", then "fix(p4): production build passes".
3. Wiring read-through (don't run): StoreShell + ChatDock on every store page; ChatPanel page variant in admin + dashboard; proxy + getCurrentStore; Sileo once;
   root .env loaded by web/worker/prisma; path stores: proxy rewrite + x-store-base, StoreBaseProvider in StoreShell, no hard-coded storefront paths
   (grep `href="/` and `redirect("/` under app/(store), components/store, components/chat), no raw fetch("/api; Google start/callback + /auth/sso; banners + contact (admin, reseller, storefront fallbacks); /reseller/upgrade main-only;
   two wallet cards + Close store; live payment card.
4. Security read-through: no ids from body/model; AI writes only via approval; no money tools; no secrets/OTP in logs; idempotent payment + ledger;
   OTP hashed + limits; OAuth state + PKCE + email_verified; SSO single-use + store-bound; Google never admin; lucide only, no emoji.
5. README demo script (WP5 writes it): (a) buy MLBB → Simulate scan → delivered (b) Player ID 00000 → failed → admin refund (c) Steam voucher code
   (d) Genshin server select (e) reseller signup + $5 + branding/banners/contact/prices (f) buy on reseller store → earnings → withdraw → admin paid
   (g) Continue with Google on demo.localhost (h) emails received (i) AI "price ml" + "I have $5 for MLBB" → Approve → live QR card
   (j) injection flagged in /admin/ai-logs (k) close store (l) customer "Become a reseller" upgrade
   (m) public: open https://fancy-affiliate-canon.ngrok-free.dev/s/demo on a phone (mobile data) → log in → buy → scan the QR.
6. Do NOT run the app or any flow. Report "implemented / typechecked / builds" (A.6).
```

---

# PART F — Contract files (written in P1 step 4 by the F.0 extractor)
These files were used successfully in the v1 build and updated for v2 (verified: db/core/ai/worker typecheck with 0 errors). Never retype them by hand — run F.0. F.12 (package.json files) is written with the editor. F.8 (worker stub) has no heading of its own — it is the one-line `apps/worker/src/index.ts` inside F.12.

### F.0 Extractor — copy to /tmp/extract-part-f.mjs (outside the repo) and run `node /tmp/extract-part-f.mjs .` from the repo root
```js
// One-off helper (keep it OUTSIDE the repo, e.g. /tmp/extract-part-f.mjs). Usage: node /tmp/extract-part-f.mjs <repo root>
// 1) writes every "### F.x … — `path`" code block of BUILD_PROMPT.md to <root>/<path> byte-for-byte
// 2) creates the F.6 stub files (packages/core/src/<module>.ts) + packages/core/src/index.ts
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? process.cwd());
const md = fs.readFileSync(path.join(root, "BUILD_PROMPT.md"), "utf8");
const FENCE = "`".repeat(3);
const write = (rel, text) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text.endsWith("\n") ? text : text + "\n");
};

// 1) contract files
const block = new RegExp("^### F\\.[0-9a-z]+ [^\\n]*— `([^`]+)`\\n" + FENCE + "[a-z]*\\n([\\s\\S]*?)\\n" + FENCE + "$", "gm");
let m;
let files = 0;
while ((m = block.exec(md))) {
  if (m[1] === ".env") throw new Error("refusing to write .env");
  write(m[1], m[2]);
  files++;
}

// 2) F.6 stubs: one file per "// ───────── <name>.ts" section; bodies throw NOT_IMPLEMENTED
const sig = md.match(new RegExp("### F\\.6[^\\n]*\\n" + FENCE + "ts\\n([\\s\\S]*?)\\n" + FENCE))[1];
const parts = sig.split(/^\/\/ ───────── ([a-z-]+\.ts)[^\n]*$/m);
let stubs = 0;
for (let i = 1; i < parts.length; i += 2) {
  const body = parts[i + 1];
  let out = "";
  let k = 0;
  while (k < body.length) {
    const st = body.indexOf("export ", k);
    if (st < 0) { out += body.slice(k); break; }
    if (!/^export (async )?function /.test(body.slice(st))) { out += body.slice(k, st + 7); k = st + 7; continue; }
    out += body.slice(k, st);
    let depth = 0;
    let j = st;
    for (; j < body.length; j++) {
      const c = body[j];
      if ("({<[".includes(c)) depth++;
      else if (")}>]".includes(c)) { if (!(c === ">" && body[j - 1] === "=")) depth--; }
      else if (c === ";" && depth === 0) break;
    }
    const decl = body.slice(st, j);
    out += decl + (decl.includes("isStoreOpen") ? ' { return store.status === "ACTIVE"; }' : ' { throw new Error("NOT_IMPLEMENTED"); }');
    k = j + 1;
  }
  write(path.join("packages/core/src", parts[i]), out.trimStart());
  stubs++;
}
const idx = sig.match(/packages\/core\/src\/index\.ts:\n([\s\S]*?)\n\/\/ \(internal/)[1]
  .split("\n").map((l) => l.replace(/^\/\/\s*/, "")).join("\n");
write("packages/core/src/index.ts", idx);
console.log(`Part F: ${files} contract files, ${stubs} stub files + packages/core/src/index.ts written under ${root}`);
```
### F.1a Prisma schema — `packages/db/prisma/schema.prisma`
```prisma
generator client {
  provider = "prisma-client"           // Prisma 7 generator
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"              // Prisma 7: URL lives in prisma.config.ts, not here
}

// Spec §3 enums (expanded to one value per line — Prisma does not accept single-line enums)
enum Role {
  ADMIN
  RESELLER
}

enum StoreStatus {
  PENDING_PAYMENT
  ACTIVE
  SUSPENDED
  CLOSING
  CLOSED
}

enum OrderStatus {
  PENDING_PAYMENT
  PAID
  PROCESSING
  DELIVERED
  FAILED
  REFUNDED
  EXPIRED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  PAID
  EXPIRED
}

enum PaymentPurpose {
  ORDER
  RESELLER_DEPOSIT
}

enum LedgerType {
  DEPOSIT
  PROFIT
  WITHDRAWAL
  WITHDRAWAL_REVERSAL
  DEPOSIT_REFUND
  DEPOSIT_REFUND_REVERSAL
  ADJUSTMENT
}

enum WalletAccount {
  DEPOSIT
  EARNINGS
}

enum WithdrawalStatus {
  PENDING
  PAID
  REJECTED
}

enum ActorType {
  CUSTOMER
  ADMIN
  RESELLER
}

enum ActionStatus {
  PENDING
  APPROVED
  REJECTED
  EXPIRED
  EXECUTED
  FAILED
}

enum NotifyTarget {
  ADMIN
  STORE_OWNER
  CUSTOMER
}

enum LinkPurpose {
  SSO_LOGIN
}

enum OtpPurpose {
  CUSTOMER_SIGNUP
  RESELLER_SIGNUP
  PASSWORD_RESET
}

enum GameCategory {
  MOBILE
  PC
  VOUCHER
}

// see §4.10
enum InputPreset {
  PLAYER_ID
  PLAYER_ID_ZONE
  UID_SERVER
  RIOT_ID
  NONE
}

model User {
  id            String       @id @default(cuid())
  email         String       @unique
  passwordHash  String?
  name          String
  phone         String?
  role          Role
  googleSub     String?      @unique
  emailVerifiedAt DateTime?
  store         Store?
  createdAt     DateTime     @default(now())
}

model LinkToken {             // one-time SSO tokens: Google login → back to the right store (§4.11)
  token      String        @id                   // random 32-byte hex
  purpose    LinkPurpose
  storeId    String
  customerId String
  expiresAt  DateTime                            // 60 s
  usedAt     DateTime?
  createdAt  DateTime      @default(now())
}

model Store {
  id             String              @id @default(cuid())
  slug           String              @unique         // "main" for admin store
  name           String
  isMain         Boolean             @default(false)
  status         StoreStatus         @default(PENDING_PAYMENT)
  ownerId        String?             @unique
  owner          User?               @relation(fields: [ownerId], references: [id])
  logoUrl        String?
  primaryColor   String              @default("#2563eb")
  welcomeText    String?
  contactTelegram String?                              // footer: Telegram / WhatsApp number or link (§4.12)
  contactPhone    String?                              // footer: phone number (§4.12)
  notifyEachSale Boolean             @default(true)  // email the reseller on every delivered sale (§7)
  wallet         Wallet?
  prices         StoreProductPrice[]
  customers      Customer[]
  orders         Order[]
  payments       Payment[]
  withdrawals    Withdrawal[]
  banners        Banner[]
  createdAt      DateTime            @default(now())
  updatedAt      DateTime            @updatedAt
}

model Game {
  id             String    @id @default(cuid())
  slug           String    @unique
  name           String
  imageUrl       String?
  category       GameCategory @default(MOBILE)
  inputPreset    InputPreset  @default(PLAYER_ID)
  aliases        String[]                          // search + AI fast path: ["ml","mlbb","mobile legend"]
  popular        Boolean      @default(false)
  currencyName   String?                           // "Diamonds", "UC", "Genesis Crystals"…
  tagline        String?                           // short line under the game tile: "Diamonds, Weekly Pass"
  active         Boolean   @default(true)
  sortOrder      Int       @default(0)
  products       Product[]
}

model Product {
  id         String              @id @default(cuid())
  gameId     String
  game       Game                @relation(fields: [gameId], references: [id])
  name       String                                   // "86 Diamonds"
  basePrice  Decimal             @db.Decimal(10, 2)
  active     Boolean             @default(true)
  sortOrder  Int                 @default(0)
  prices     StoreProductPrice[]
  orders     Order[]
}

model StoreProductPrice {
  storeId   String
  productId String
  price     Decimal @db.Decimal(10, 2)
  store     Store   @relation(fields: [storeId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  @@id([storeId, productId])
}

model Customer {
  id               String   @id @default(cuid())
  storeId          String
  store            Store    @relation(fields: [storeId], references: [id])
  name             String?
  email            String?
  passwordHash     String?
  emailVerifiedAt  DateTime?
  googleSub        String?
  avatarUrl        String?
  savedIds         Json     @default("{}")         // { [gameSlug]: { playerId?, zoneId?, server? } }
  orders           Order[]
  createdAt        DateTime @default(now())
  @@unique([storeId, email])
  @@unique([storeId, googleSub])
}

model EmailOtp {              // §4.11 — signup / password-reset codes
  id         String     @id @default(cuid())
  email      String
  purpose    OtpPurpose
  storeId    String?                            // customer signups are per store
  codeHash   String                             // sha256(code + JWT_SECRET), never the code
  payload    Json?                              // pending signup data (name, passwordHash, …) until verified
  attempts   Int        @default(0)
  resendCount Int       @default(0)               // resends of THIS code request (each resend = a new code on the same row)
  lastSentAt DateTime   @default(now())           // 60 s resend cooldown; hourly limit = Σ(1 + resendCount) of rows for the email with lastSentAt > now - 1h
  expiresAt  DateTime                           // 10 min
  consumedAt DateTime?
  createdAt  DateTime   @default(now())
  @@index([email, purpose, createdAt])
}

model Order {
  id           String      @id @default(cuid())
  code         String      @unique                    // "ORD-7K3P9Q"
  storeId      String
  store        Store       @relation(fields: [storeId], references: [id])
  customerId   String
  customer     Customer    @relation(fields: [customerId], references: [id])
  productId    String
  product      Product     @relation(fields: [productId], references: [id])
  productName  String                                  // snapshot "MLBB · 86 Diamonds"
  playerId     String?                              // Player ID / UID / Riot ID (null for vouchers)
  zoneId       String?
  server       String?                              // UID_SERVER games
  deliveryCode String?                              // vouchers: code shown after delivery (demo: fake)
  sellPrice    Decimal     @db.Decimal(10, 2)
  basePrice    Decimal     @db.Decimal(10, 2)
  profit       Decimal     @db.Decimal(10, 2)          // sellPrice - basePrice (0 for main store)
  status       OrderStatus @default(PENDING_PAYMENT)
  failReason   String?
  paidAt       DateTime?
  deliveredAt  DateTime?
  payment      Payment?
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  @@index([storeId, status])
}

model Payment {
  id        String         @id @default(cuid())
  token     String         @unique                   // random 32-byte hex, used in pay URL
  purpose   PaymentPurpose
  amount    Decimal        @db.Decimal(10, 2)
  currency  String         @default("USD")
  status    PaymentStatus  @default(PENDING)
  storeId   String
  store     Store          @relation(fields: [storeId], references: [id])
  orderId   String?        @unique
  order     Order?         @relation(fields: [orderId], references: [id])
  expiresAt DateTime
  paidAt    DateTime?
  createdAt DateTime       @default(now())
}

model Wallet {
  id       String        @id @default(cuid())
  storeId  String        @unique
  store    Store         @relation(fields: [storeId], references: [id])
  depositBalance  Decimal   @default(0) @db.Decimal(12, 2)   // "Wallet": the $5 signup deposit
  earningsBalance Decimal   @default(0) @db.Decimal(12, 2)   // "Earnings": profit, withdrawable
  ledger   LedgerEntry[]
}

model LedgerEntry {
  id        String     @id @default(cuid())
  walletId  String
  wallet    Wallet     @relation(fields: [walletId], references: [id])
  type      LedgerType
  account   WalletAccount                              // which balance this entry changes
  amount    Decimal    @db.Decimal(12, 2)              // signed: +credit / -debit
  refId     String?                                    // orderId / paymentId / withdrawalId
  note      String?
  createdAt DateTime   @default(now())
  @@unique([type, refId])                              // idempotency: one PROFIT per order etc.
}

model Withdrawal {
  id          String           @id @default(cuid())
  storeId     String
  store       Store            @relation(fields: [storeId], references: [id])
  source      WalletAccount    @default(EARNINGS)      // EARNINGS = normal withdrawal, DEPOSIT = $5 refund on store close
  amount      Decimal          @db.Decimal(12, 2)
  method      String                                   // "ABA", "ACLEDA", "KHQR"...
  accountInfo String                                   // account name + number / KHQR string
  status      WithdrawalStatus @default(PENDING)
  adminNote   String?
  createdAt   DateTime         @default(now())
  processedAt DateTime?
}

model Notification {          // EMAIL outbox, sent by the worker (§7)
  id             String       @id @default(cuid())
  target         NotifyTarget
  storeId        String?
  toEmail        String                                // resolved at enqueue time
  fromName       String                                // shop name, or reseller store name (white-label)
  type           String                                // see §7 email table
  subject        String
  text           String                                // plain-text body
  html           String?                               // simple HTML body
  payload        Json?
  sentAt         DateTime?
  attempts       Int          @default(0)
  createdAt      DateTime     @default(now())
  @@index([sentAt])
}

model PendingAction {         // AI write actions waiting for human approval
  id         String       @id @default(cuid())
  actorType  ActorType
  actorId    String
  storeId    String?
  tool       String
  args       Json
  summary    String
  status     ActionStatus @default(PENDING)
  result     Json?
  expiresAt  DateTime
  createdAt  DateTime     @default(now())
  decidedAt  DateTime?
}

model AiConversation {
  id         String    @id @default(cuid())
  actorType  ActorType
  actorId    String
  storeId    String?
  messages   Json      @default("[]")                  // last 20 {role, content}
  updatedAt  DateTime  @updatedAt
  @@unique([actorType, actorId])
}

model AiLog {
  id         String    @id @default(cuid())
  actorType  ActorType
  actorId    String
  storeId    String?
  input      String
  toolCalls  Json
  output     String
  source     String?                                 // "fastpath" | "model" | "fallback"
  errorCode  String?                                 // provider/timeout error code (never the key)
  flagged    Boolean   @default(false)
  createdAt  DateTime  @default(now())
  @@index([actorType, actorId, createdAt])
}

model Banner {               // promo slider per store (§4.12). Main store = admin; reseller stores = owner.
  id         String   @id @default(cuid())
  storeId    String
  store      Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  title      String
  subtitle   String?
  imageUrl   String                                  // absolute https URL or /path under apps/web/public
  linkUrl    String?                                 // local path only, e.g. /game/mlbb
  buttonText String?
  sortOrder  Int      @default(0)
  active     Boolean  @default(true)
  createdAt  DateTime @default(now())
  @@index([storeId, active, sortOrder])
}

model Settings {
  id                   Int     @id @default(1)
  shopName             String  @default("TopUp KH")
  merchantName         String  @default("TopUp KH Co., Ltd")
  defaultMarkupPercent Int     @default(10)
  maxMarkupPercent     Int     @default(50)
  resellerDeposit      Decimal @default(5) @db.Decimal(10, 2)
  minWithdrawal        Decimal @default(5) @db.Decimal(10, 2)
}
```
### F.1b Prisma config — `packages/db/prisma.config.ts`
```ts
import { config } from "dotenv";
config({ path: "../../.env" }); // single root .env (existing env vars win, e.g. in Docker)
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: env("DATABASE_URL") },
});
```
### F.1c DB client — `packages/db/src/index.ts`
```ts
import { PrismaClient, Prisma } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma =
  g.prisma ?? new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
if (process.env.NODE_ENV !== "production") g.prisma = prisma;

export { Prisma };
export * from "./generated/prisma/client";
```
### F.2 Seed (reads seed-data/catalog.json) — `packages/db/prisma/seed.ts`
```ts
/**
 * Seed — LOCAL DEMO DATA ONLY. Catalog (games, packages, banners, image URLs) comes from
 * <repo root>/seed-data/catalog.json. Re-runnable: everything is upserted by unique keys.
 * Demo accounts (LOCAL DEMO ONLY): admin ahboy5518@gmail.com (ADMIN_PASSWORD), reseller ahboy5519@gmail.com + customer ahboy551819@gmail.com
 * (DEMO_PASSWORD) — both default "sethadmin". Every run RE-APPLIES these passwords, so change them in .env + re-seed before sharing a public URL.
 */
import { config } from "dotenv";
config({ path: "../../.env" });

import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// ───────────────────────── catalog.json schema ─────────────────────────
const Money = z.string().regex(/^\d{1,8}\.\d{2}$/);
const Catalog = z.object({
  version: z.literal(1),
  games: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{2,40}$/),
        name: z.string().min(1),
        category: z.enum(["MOBILE", "PC", "VOUCHER"]),
        inputPreset: z.enum(["PLAYER_ID", "PLAYER_ID_ZONE", "UID_SERVER", "RIOT_ID", "NONE"]),
        popular: z.boolean(),
        sortOrder: z.number().int().min(0),
        currencyName: z.string().nullable(),
        tagline: z.string().max(60).nullable().optional(),
        aliases: z.array(z.string().min(1)),
        imageUrl: z.string().min(1).nullable().optional(),
        packages: z.array(z.object({ name: z.string().min(1), basePrice: Money })).min(1),
      }),
    )
    .min(1),
  banners: z
    .array(
      z.object({
        title: z.string().min(1),
        subtitle: z.string().optional(),
        imageUrl: z.string().min(1),
        linkUrl: z.string().optional(),
        buttonText: z.string().optional(),
        sortOrder: z.number().int().min(0),
        active: z.boolean(),
      }),
    )
    .default([]),
});

// packages/db/prisma/seed.ts → repo root is three levels up
const catalogPath = new URL("../../../seed-data/catalog.json", import.meta.url);
const catalog = Catalog.parse(JSON.parse(readFileSync(catalogPath, "utf8")));

/** Half-up rounding to 2 decimal places using Decimal (never float). */
function roundMoney(d: Prisma.Decimal): Prisma.Decimal {
  return d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Deterministic product id so the seed stays re-runnable (Product has no natural unique key). */
function productId(gameSlug: string, index: number): string {
  return `seed_${gameSlug.replace(/-/g, "_")}_${index}`;
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "ahboy5518@gmail.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "sethadmin";
  const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "sethadmin";

  // 1) Settings row
  const settings = await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  // 2) Admin user
  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", passwordHash: adminHash },
    create: { email: adminEmail, passwordHash: adminHash, name: "Admin", role: "ADMIN", emailVerifiedAt: new Date() },
  });

  // 3) Main store
  const mainStore = await prisma.store.upsert({
    where: { slug: "main" },
    update: { isMain: true },
    create: {
      slug: "main", name: settings.shopName, isMain: true, status: "ACTIVE", ownerId: null,
      contactTelegram: "012 345 678", contactPhone: "023 456 789",
    },
  });

  // 4) Games + products from catalog.json (sortOrder from the file; popular shown first by the UI)
  const products: { id: string; basePrice: Prisma.Decimal }[] = [];
  for (const g of catalog.games) {
    const data = {
      name: g.name, category: g.category, inputPreset: g.inputPreset, popular: g.popular, aliases: g.aliases,
      currencyName: g.currencyName, tagline: g.tagline ?? null, imageUrl: g.imageUrl ?? null, sortOrder: g.sortOrder,
    };
    const game = await prisma.game.upsert({
      where: { slug: g.slug },
      update: data,
      create: { slug: g.slug, active: true, ...data },
    });
    for (const [pi, pkg] of g.packages.entries()) {
      const id = productId(g.slug, pi);
      const basePrice = new Prisma.Decimal(pkg.basePrice);
      await prisma.product.upsert({
        where: { id },
        update: { name: pkg.name, basePrice, sortOrder: pi },
        create: { id, gameId: game.id, name: pkg.name, basePrice, sortOrder: pi, active: true },
      });
      products.push({ id, basePrice });
    }
  }

  // 5) Main-store banners from catalog.json (deterministic ids → re-runnable)
  for (const [i, b] of catalog.banners.entries()) {
    const id = `seed_banner_main_${i}`;
    const data = {
      title: b.title, subtitle: b.subtitle ?? null, imageUrl: b.imageUrl, linkUrl: b.linkUrl ?? null,
      buttonText: b.buttonText ?? null, sortOrder: b.sortOrder, active: b.active,
    };
    await prisma.banner.upsert({ where: { id }, update: data, create: { id, storeId: mainStore.id, ...data } });
  }

  // 6) Demo reseller (LOCAL DEMO ONLY). No banners → its store shows its logo / name tile (§4.12).
  const resellerHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const reseller = await prisma.user.upsert({
    where: { email: "ahboy5519@gmail.com" },
    update: { passwordHash: resellerHash },
    create: {
      email: "ahboy5519@gmail.com", passwordHash: resellerHash, name: "Demo Reseller", phone: "012345678",
      role: "RESELLER", emailVerifiedAt: new Date(),
    },
  });
  const demoStore = await prisma.store.upsert({
    where: { slug: "demo" },
    update: {},
    create: {
      slug: "demo", name: "Demo Gaming Store", status: "ACTIVE", ownerId: reseller.id,
      contactTelegram: "098 765 432",
    },
  });

  const deposit = new Prisma.Decimal("5.00");
  await prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { storeId: demoStore.id },
      update: {},
      create: { storeId: demoStore.id, depositBalance: 0, earningsBalance: 0 },
    });
    const refId = `seed-deposit-${demoStore.id}`;
    const existing = await tx.ledgerEntry.findUnique({ where: { type_refId: { type: "DEPOSIT", refId } } });
    if (!existing) {
      await tx.ledgerEntry.create({
        data: { walletId: wallet.id, type: "DEPOSIT", account: "DEPOSIT", amount: deposit, refId, note: "Demo signup deposit (seed)" },
      });
      await tx.wallet.update({ where: { id: wallet.id }, data: { depositBalance: { increment: deposit } } });
    }
  });

  // 7) Demo customer (LOCAL DEMO ONLY) — customers are per store, so seed the same login on main AND demo
  const customerHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const store of [mainStore, demoStore]) {
    await prisma.customer.upsert({
      where: { storeId_email: { storeId: store.id, email: "ahboy551819@gmail.com" } },
      update: { passwordHash: customerHash },
      create: {
        storeId: store.id, email: "ahboy551819@gmail.com", name: "Demo Customer",
        passwordHash: customerHash, emailVerifiedAt: new Date(),
      },
    });
  }

  const markup = new Prisma.Decimal("1.10");
  for (const p of products) {
    const price = roundMoney(p.basePrice.mul(markup));
    await prisma.storeProductPrice.upsert({
      where: { storeId_productId: { storeId: demoStore.id, productId: p.id } },
      update: { price },
      create: { storeId: demoStore.id, productId: p.id, price },
    });
  }

  console.log(`Seed done: ${catalog.games.length} games, ${products.length} products, ${catalog.banners.length} banners, main + demo stores, demo admin/reseller/customer accounts.`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
```
### F.3 Host resolution (pure, edge-safe) — `packages/core/src/tenant.ts`
```ts
/**
 * Host → store resolution. PURE and edge-safe: no imports from @shop/db or node-only modules.
 * Exported from "@shop/core/tenant" for src/proxy.ts.
 */

export type HostResolution = { kind: "main" } | { kind: "store"; slug: string } | { kind: "invalid" };

/** Subdomain rule: 3–20 chars, a-z 0-9 and inner hyphens. */
export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$/;

export const RESERVED_SLUGS: readonly string[] = [
  "www", "admin", "api", "app", "main", "mail", "dashboard", "static", "assets", "pay", "staff", "root", "support", "help",
];

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug) && !RESERVED_SLUGS.includes(slug);
}

function splitHost(host: string): { hostname: string; port: string | null } {
  const h = host.trim().toLowerCase();
  if (h.startsWith("[")) {
    // IPv6 literal, e.g. [::1]:3000
    const end = h.indexOf("]");
    const hostname = h.slice(0, end + 1);
    const rest = h.slice(end + 1);
    return { hostname, port: rest.startsWith(":") ? rest.slice(1) : null };
  }
  const idx = h.lastIndexOf(":");
  if (idx === -1) return { hostname: h, port: null };
  return { hostname: h.slice(0, idx), port: h.slice(idx + 1) };
}

function isPrivateIPv4(hostname: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if ([m[1], m[2], m[3], m[4]].some((p) => Number(p) > 255)) return false;
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

function sameHost(a: { hostname: string; port: string | null }, b: { hostname: string; port: string | null }): boolean {
  if (a.hostname !== b.hostname) return false;
  // ROOT_DOMAIN without a port matches any port (e.g. behind a proxy); with a port it must match.
  return b.port === null || a.port === b.port;
}

/**
 * localhost / 127.0.0.1 / private LAN IPs / ROOT_DOMAIN → main
 * <slug>.localhost[:port] or <slug>.<ROOT_DOMAIN> → store
 * anything else → invalid (fail closed)
 */
export function resolveHost(host: string, rootDomain?: string): HostResolution {
  if (!host || host.length > 255) return { kind: "invalid" };
  const rawRoot =
    rootDomain ?? (typeof process !== "undefined" ? process.env.ROOT_DOMAIN : undefined) ?? "fancy-affiliate-canon.ngrok-free.dev";
  // ROOT_DOMAIN is host[:port]; tolerate a pasted URL ("https://x.ngrok-free.dev/") so the public host never fails closed.
  const root = splitHost(rawRoot.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, ""));
  const h = splitHost(host);
  if (h.port !== null && !/^\d{1,5}$/.test(h.port)) return { kind: "invalid" };

  if (h.hostname === "localhost" || h.hostname === "[::1]" || isPrivateIPv4(h.hostname) || sameHost(h, root)) {
    return { kind: "main" };
  }

  const subOf = (parent: string): string | null => {
    if (!h.hostname.endsWith(`.${parent}`)) return null;
    const label = h.hostname.slice(0, -(parent.length + 1));
    return label.includes(".") ? null : label;
  };

  let label = subOf("localhost");
  if (label === null && (root.port === null || h.port === root.port)) label = subOf(root.hostname);
  if (label === null) return { kind: "invalid" };
  if (!isValidSlug(label)) return { kind: "invalid" };
  return { kind: "store", slug: label };
}

/** Only allow safe local paths ("/x/y?z"); everything else becomes the fallback. Prevents open redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || typeof next !== "string" || next.length > 300) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next) || /^\/[a-z]+:/i.test(next)) return fallback;
  return next;
}

// ───────────────────────── Path-based stores (§2, B.5): <main host>/s/<slug>/… ─────────────────────────

/**
 * "/s/demo/game/mlbb" → { slug: "demo", base: "/s/demo", rest: "/game/mlbb" } ("/s/demo" → rest "/").
 * Anything else, or an invalid / reserved slug → null. Used by src/proxy.ts and the browser fetcher.
 */
export function parseStorePath(pathname: string): { slug: string; base: string; rest: string } | null {
  const m = /^\/s\/([^/?#]+)(\/[^?#]*)?$/.exec(pathname);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (!isValidSlug(slug)) return null;
  return { slug, base: `/s/${slug}`, rest: m[2] || "/" };
}

/** Store base ("" or "/s/<slug>") + store-relative path ("/", "/game/x", "/?product=1") → URL path. */
export function withStoreBase(base: string, path: string): string {
  if (!base) return path;
  if (path === "/" || path === "") return base;
  if (path.startsWith("/?") || path.startsWith("/#")) return base + path.slice(1);
  return base + path;
}

/** Browser pathname → store-relative path ("/s/demo/orders" → "/orders"); unchanged when it is not under base. */
export function stripStoreBase(base: string, pathname: string): string {
  if (!base) return pathname;
  if (pathname === base) return "/";
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : pathname;
}

/**
 * Public base URL of a store for links that leave the current page (emails, dashboard, Google SSO return).
 * main → PUBLIC_WEB_URL origin; reseller → origin + "/s/<slug>". Works on any single domain (localhost, LAN IP, ngrok).
 */
export function storeBaseUrl(slug: string, publicWebUrl: string): string {
  const origin = new URL(publicWebUrl).origin;
  return slug === "main" ? origin : `${origin}/s/${slug}`;
}
```
### F.4 Input presets — `packages/core/src/presets.ts`
```ts
/**
 * Game input presets (§4.10). Lives in code (not the DB) so the web form, AI tools and
 * server validation share ONE definition. Client-safe: no DB imports.
 */
import { z } from "zod";
import type { InputPresetName } from "./types";

export type FieldKey = "playerId" | "zoneId" | "server";

export type FieldSpec = {
  key: FieldKey;
  label: string;
  type: "text" | "select";
  placeholder?: string;
  options?: string[];
};

export type PlayerInput = { playerId?: string; zoneId?: string; server?: string };

export const UID_SERVERS = ["Asia", "America", "Europe", "TW/HK/MO"] as const;

const t = (max: number) => z.string().trim().max(max);

export type PresetDef = {
  fields: FieldSpec[];
  /** Validates the player fields for this preset and strips any field the preset does not use. */
  schema: z.ZodType<PlayerInput>;
  format(v: PlayerInput): string;
};

export const PRESETS: Record<InputPresetName, PresetDef> = {
  PLAYER_ID: {
    fields: [{ key: "playerId", label: "Player ID", type: "text", placeholder: "12345678" }],
    schema: z
      .object({ playerId: t(15).regex(/^\d{4,15}$/, "Player ID must be 4–15 digits") })
      .transform((v): PlayerInput => ({ playerId: v.playerId })),
    format: (v) => v.playerId ?? "",
  },
  PLAYER_ID_ZONE: {
    fields: [
      { key: "playerId", label: "Player ID", type: "text", placeholder: "12345678" },
      { key: "zoneId", label: "Zone ID", type: "text", placeholder: "1234" },
    ],
    schema: z
      .object({
        playerId: t(15).regex(/^\d{4,15}$/, "Player ID must be 4–15 digits"),
        zoneId: t(6).regex(/^\d{1,6}$/, "Zone ID must be 1–6 digits"),
      })
      .transform((v): PlayerInput => ({ playerId: v.playerId, zoneId: v.zoneId })),
    format: (v) => `${v.playerId ?? ""} (${v.zoneId ?? ""})`,
  },
  UID_SERVER: {
    fields: [
      { key: "playerId", label: "UID", type: "text", placeholder: "812345678" },
      { key: "server", label: "Server", type: "select", options: [...UID_SERVERS] },
    ],
    schema: z
      .object({
        playerId: t(10).regex(/^\d{9,10}$/, "UID must be 9–10 digits"),
        server: z.enum(UID_SERVERS, { message: "Choose a server" }),
      })
      .transform((v): PlayerInput => ({ playerId: v.playerId, server: v.server })),
    format: (v) => `${v.playerId ?? ""} · ${v.server ?? ""}`,
  },
  RIOT_ID: {
    fields: [{ key: "playerId", label: "Riot ID", type: "text", placeholder: "Player#SEA1" }],
    schema: z
      .object({ playerId: t(22).regex(/^.{3,16}#[A-Za-z0-9]{2,5}$/, "Riot ID must look like Name#TAG") })
      .transform((v): PlayerInput => ({ playerId: v.playerId })),
    format: (v) => v.playerId ?? "",
  },
  NONE: {
    fields: [],
    schema: z.object({}).transform((): PlayerInput => ({})),
    format: () => "Gift card",
  },
};

/** Validate player fields with the game's preset. Returns only the fields that preset uses. */
export function parsePlayerInput(preset: InputPresetName, input: PlayerInput): PlayerInput {
  return PRESETS[preset].schema.parse(input);
}
```
### F.5a Errors — `packages/core/src/errors.ts`
```ts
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
```
### F.5b Types + zod schemas (client-safe) — `packages/core/src/types.ts`
```ts
/**
 * DTOs + zod input schemas for @shop/core (§5). CLIENT-SAFE: only zod at runtime, no DB imports.
 * Money is always a string in DTOs ("1.65").
 */
import { z } from "zod";

// ───────────────────────── Enum mirrors (string unions, match Prisma §3) ─────────────────────────
export const ROLES = ["ADMIN", "RESELLER"] as const;
export const STORE_STATUSES = ["PENDING_PAYMENT", "ACTIVE", "SUSPENDED", "CLOSING", "CLOSED"] as const;
export const ORDER_STATUSES = [
  "PENDING_PAYMENT", "PAID", "PROCESSING", "DELIVERED", "FAILED", "REFUNDED", "EXPIRED", "CANCELLED",
] as const;
export const PAYMENT_STATUSES = ["PENDING", "PAID", "EXPIRED"] as const;
export const PAYMENT_PURPOSES = ["ORDER", "RESELLER_DEPOSIT"] as const;
export const LEDGER_TYPES = [
  "DEPOSIT", "PROFIT", "WITHDRAWAL", "WITHDRAWAL_REVERSAL", "DEPOSIT_REFUND", "DEPOSIT_REFUND_REVERSAL", "ADJUSTMENT",
] as const;
export const WALLET_ACCOUNTS = ["DEPOSIT", "EARNINGS"] as const;
export const WITHDRAWAL_STATUSES = ["PENDING", "PAID", "REJECTED"] as const;
export const GAME_CATEGORIES = ["MOBILE", "PC", "VOUCHER"] as const;
export const INPUT_PRESETS = ["PLAYER_ID", "PLAYER_ID_ZONE", "UID_SERVER", "RIOT_ID", "NONE"] as const;
export const WITHDRAWAL_METHODS = ["ABA", "ACLEDA", "Wing", "KHQR"] as const;

export type RoleName = (typeof ROLES)[number];
export type StoreStatusName = (typeof STORE_STATUSES)[number];
export type OrderStatusName = (typeof ORDER_STATUSES)[number];
export type PaymentStatusName = (typeof PAYMENT_STATUSES)[number];
export type PaymentPurposeName = (typeof PAYMENT_PURPOSES)[number];
export type LedgerTypeName = (typeof LEDGER_TYPES)[number];
export type WalletAccountName = (typeof WALLET_ACCOUNTS)[number];
export type WithdrawalStatusName = (typeof WITHDRAWAL_STATUSES)[number];
export type GameCategoryName = (typeof GAME_CATEGORIES)[number];
export type InputPresetName = (typeof INPUT_PRESETS)[number];
export type WithdrawalMethod = (typeof WITHDRAWAL_METHODS)[number];

export type Money = string;
export type ReportRange = "today" | "7d" | "30d";

// ───────────────────────── DTOs ─────────────────────────
export type StorePublic = {
  id: string;
  slug: string;
  name: string;
  isMain: boolean;
  status: StoreStatusName;
  logoUrl: string | null;
  primaryColor: string;
  welcomeText: string | null;
  contactTelegram: string | null;
  contactPhone: string | null;
};

/** Store as seen by its owner (dashboard) or admin. */
export type StoreOwnerView = StorePublic & { notifyEachSale: boolean; ownerId: string | null; createdAt: string };

export type CatalogPackage = {
  id: string;
  name: string;
  price: Money;
  /** Only when getCatalog(..., { includeBase: true }) — staff views. Never sent to customers of reseller stores. */
  basePrice?: Money;
  profit?: Money;
};

export type CatalogGame = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  category: GameCategoryName;
  inputPreset: InputPresetName;
  fields: import("./presets").FieldSpec[];
  aliases: string[];
  popular: boolean;
  currencyName: string | null;
  tagline: string | null;
  packages: CatalogPackage[];
};

export type AdminProductRow = { id: string; name: string; basePrice: Money; active: boolean; sortOrder: number };
export type AdminGameRow = {
  id: string; slug: string; name: string; imageUrl: string | null; category: GameCategoryName; inputPreset: InputPresetName;
  aliases: string[]; popular: boolean; currencyName: string | null; tagline: string | null; active: boolean; sortOrder: number;
  products: AdminProductRow[];
};

export type CustomerDTO = {
  id: string;
  storeId: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
  hasGoogle: boolean;
};

export type StaffUserDTO = {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  storeId: string | null;
  storeSlug: string | null;
  storeStatus: StoreStatusName | null;
};

export type StaffSession = { userId: string; role: RoleName; storeId?: string };

export type OrderView = {
  id: string;
  code: string;
  storeId: string;
  productId: string;
  productName: string;
  gameSlug: string | null;
  playerId: string | null;
  zoneId: string | null;
  server: string | null;
  /** Preset-formatted player display, e.g. "12345678 (1234)" or "Gift card". */
  playerDisplay: string;
  deliveryCode: string | null;
  sellPrice: Money;
  status: OrderStatusName;
  failReason: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  paymentId: string | null;
  /** Staff-only fields (admin / owning reseller). Never set in customer views. */
  basePrice?: Money;
  profit?: Money;
  storeSlug?: string;
  storeName?: string;
  customerLabel?: string; // masked email or name — staff views only
};

export type PaymentView = {
  id: string;
  token: string;
  amount: Money;
  expiresAt: string;
  status: PaymentStatusName;
  payUrl: string;
  qrDataUrl: string;
};

export type PayPageView = {
  merchantName: string;
  amount: Money;
  currency: string;
  purpose: PaymentPurposeName;
  orderCode: string | null;
  status: PaymentStatusName;
  expiresAt: string;
};

export type ResellerPriceRow = {
  productId: string;
  gameSlug: string;
  gameName: string;
  productName: string;
  basePrice: Money;
  price: Money;
  minPrice: Money;
  maxPrice: Money;
  profit: Money;
  isCustom: boolean;
};

export type ResellerRow = {
  storeId: string;
  slug: string;
  storeName: string;
  status: StoreStatusName;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string | null;
  depositBalance: Money;
  earningsBalance: Money;
  deliveredOrders: number;
  salesTotal: Money;
  createdAt: string;
};

export type LedgerView = {
  id: string;
  type: LedgerTypeName;
  account: WalletAccountName;
  amount: Money;
  refId: string | null;
  note: string | null;
  createdAt: string;
};

export type WalletView = { depositBalance: Money; earningsBalance: Money; ledger: LedgerView[] };

export type WithdrawalView = {
  id: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
  source: WalletAccountName;
  amount: Money;
  method: string;
  accountInfo: string;
  status: WithdrawalStatusName;
  adminNote: string | null;
  createdAt: string;
  processedAt: string | null;
};

export type SettingsView = {
  shopName: string;
  merchantName: string;
  defaultMarkupPercent: number;
  maxMarkupPercent: number;
  resellerDeposit: Money;
  minWithdrawal: Money;
};

export type SalesSummary = {
  orders: number;
  revenue: Money;
  profit: Money;
  byStatus: Record<OrderStatusName, number>;
};

export type TopProductRow = { productName: string; count: number; revenue: Money };
export type SalesDayRow = { date: string; orders: number; revenue: Money; profit: Money };
export type SuspiciousGroup = { reason: string; orders: OrderView[] };

export type BannerView = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  buttonText: string | null;
  sortOrder: number;
  active: boolean;
};

export type DepositStatusView = { storeStatus: StoreStatusName; payment: PaymentView | null };

export type AccountView = { name: string | null; maskedEmail: string; hasPassword: boolean; hasGoogle: boolean };
export type SavedIds = Record<string, { playerId?: string; zoneId?: string; server?: string }>;

// ───────────────────────── Emails (§7.2) ─────────────────────────
export const EMAIL_TYPES = [
  "OTP_CODE", "ORDER_PAID", "ORDER_DELIVERED", "ORDER_FAILED", "ORDER_FAILED_ADMIN", "NEW_RESELLER", "STORE_LIVE",
  "NEW_SALE", "WITHDRAWAL_REQUESTED", "WITHDRAWAL_PAID", "WITHDRAWAL_REJECTED", "STORE_CLOSED", "BROADCAST", "HELP_REQUEST",
] as const;
/** Exact `data` keys each template reads (all strings; money as "1.50"). notify() callers MUST pass these keys. */
export const EMAIL_DATA_KEYS: Record<(typeof EMAIL_TYPES)[number], readonly string[]> = {
  OTP_CODE: ["code"],
  ORDER_PAID: ["orderCode", "productName", "amount"],
  ORDER_DELIVERED: ["orderCode", "productName", "playerDisplay", "deliveryCode", "ordersUrl"],
  ORDER_FAILED: ["orderCode", "productName", "reason"],
  ORDER_FAILED_ADMIN: ["orderCode", "productName", "amount", "storeSlug", "reason", "adminUrl"],
  NEW_RESELLER: ["resellerName", "storeSlug", "storeName"],
  STORE_LIVE: ["storeUrl", "dashboardUrl"],
  NEW_SALE: ["orderCode", "profit", "earningsBalance"],
  WITHDRAWAL_REQUESTED: ["amount", "source", "storeSlug", "resellerName", "adminUrl"],
  WITHDRAWAL_PAID: ["amount", "source", "note"],
  WITHDRAWAL_REJECTED: ["amount", "source", "note"],
  STORE_CLOSED: ["storeSlug"],
  BROADCAST: ["subject", "text"],
  HELP_REQUEST: ["customerLabel", "storeSlug", "message"],
};
export type EmailType = (typeof EMAIL_TYPES)[number];
export type RenderedEmail = { subject: string; text: string; html: string };
/** Context for rendering: brand = sender/store name shown in the email (white-label). */
export type EmailContext = { brand: string; data: Record<string, string> };

// ───────────────────────── zod building blocks ─────────────────────────
export const MoneyString = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter an amount like 1.50");
export const Email = z.string().trim().toLowerCase().email("Enter a valid email").max(254);
export const Password = z.string().min(8, "Password must be at least 8 characters").max(128);
export const Name = z.string().trim().min(1, "Required").max(80);
export const Phone = z.string().trim().regex(/^\+?[0-9 ]{6,20}$/, "Enter a valid phone number");
export const SlugInput = z.string().trim().toLowerCase().min(3).max(20);
export const HexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #2563eb");
export const OptionalUrl = z
  .union([z.literal(""), z.string().trim().url().max(500).refine((u) => /^https?:\/\//i.test(u), "Must be http(s)")])
  .optional();
export const OtpCode = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code");
export const Id = z.string().trim().min(1).max(64);

// ───────────────────────── Inputs ─────────────────────────
export const CreateOrderInput = z.object({
  productId: Id,
  playerId: z.string().trim().max(40).optional(),
  zoneId: z.string().trim().max(10).optional(),
  server: z.string().trim().max(20).optional(),
});
export type CreateOrderInput = z.infer<typeof CreateOrderInput>;

export const LoginInput = z.object({ email: Email, password: z.string().min(1).max(128) });
export type LoginInput = z.infer<typeof LoginInput>;

/** Customer email signup (web) → startEmailSignup(CUSTOMER_SIGNUP). */
export const CustomerSignupInput = z.object({ name: Name, email: Email, password: Password });
export type CustomerSignupInput = z.infer<typeof CustomerSignupInput>;

/** Reseller email signup (web) → startEmailSignup(RESELLER_SIGNUP, extra = {phone, storeName, slug}). */
export const ResellerSignupInput = z.object({
  name: Name, email: Email, password: Password, phone: Phone, storeName: Name, slug: SlugInput,
});
export type ResellerSignupInput = z.infer<typeof ResellerSignupInput>;

/** Google path: name/email come from the verified Google profile cookie, never the body. */
export const ResellerGoogleCompleteInput = z.object({ phone: Phone, storeName: Name, slug: SlugInput });
export type ResellerGoogleCompleteInput = z.infer<typeof ResellerGoogleCompleteInput>;

/** Server-side input to registerReseller (already-verified email). */
export type ResellerRegisterInput = {
  name: string;
  email: string;
  phone: string;
  storeName: string;
  slug: string;
  /** bcrypt hash (email path). Absent on the Google path. */
  passwordHash?: string;
};

export const StartEmailSignupInput = z.object({
  purpose: z.enum(["CUSTOMER_SIGNUP", "RESELLER_SIGNUP"]),
  storeId: z.string().optional(),
  name: Name,
  email: Email,
  password: Password,
  extra: z.record(z.string(), z.string().max(200)).optional(),
});
export type StartEmailSignupInput = z.infer<typeof StartEmailSignupInput>;

export const VerifyOtpInput = z.object({ otpId: Id, code: OtpCode });
export const ResendOtpInput = z.object({ otpId: Id });
export const ForgotPasswordInput = z.object({ email: Email });
export const ResetPasswordInput = z.object({ otpId: Id, code: OtpCode, newPassword: Password });
export const SetPasswordInput = z.object({ password: Password });

export const SaveGameIdsInput = z.object({
  playerId: z.string().trim().max(40).optional(),
  zoneId: z.string().trim().max(10).optional(),
  server: z.string().trim().max(20).optional(),
});

export const BrandingInput = z.object({
  name: Name.optional(),
  logoUrl: OptionalUrl,
  primaryColor: HexColor.optional(),
  welcomeText: z.string().trim().max(300).optional(),
});
export type BrandingInput = z.infer<typeof BrandingInput>;

export const NotifySettingInput = z.object({ notifyEachSale: z.boolean() });

export const SetPricesInput = z.object({
  rows: z.array(z.object({ productId: Id, price: MoneyString })).min(1).max(500),
});
export type SetPricesInput = z.infer<typeof SetPricesInput>;

export const WithdrawalInput = z.object({
  amount: MoneyString,
  method: z.enum(WITHDRAWAL_METHODS),
  accountInfo: z.string().trim().min(3).max(200),
});
export type WithdrawalInput = z.infer<typeof WithdrawalInput>;

export const StoreCloseInput = z.object({
  method: z.enum(WITHDRAWAL_METHODS),
  accountInfo: z.string().trim().min(3).max(200),
  confirmSlug: z.string().trim().toLowerCase().max(20),
});
export type StoreCloseInput = z.infer<typeof StoreCloseInput>;

// Create schemas add defaults; Update schemas are built from the BASE shape (no defaults), so a PATCH that sends only
// { name } never resets other fields (zod 4 keeps inner defaults inside .partial()).
const GameBase = z.object({
  slug: SlugInput.regex(/^[a-z0-9-]+$/),
  name: Name,
  imageUrl: OptionalUrl,
  category: z.enum(GAME_CATEGORIES),
  inputPreset: z.enum(INPUT_PRESETS),
  popular: z.boolean(),
  aliases: z.array(z.string().trim().min(1).max(40)).max(20),
  currencyName: z.string().trim().max(40).optional(),
  tagline: z.string().trim().max(60).optional(),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
export const GameInput = GameBase.extend({
  popular: GameBase.shape.popular.default(false),
  aliases: GameBase.shape.aliases.default([]),
  active: GameBase.shape.active.default(true),
  sortOrder: GameBase.shape.sortOrder.default(0),
});
export type GameInput = z.infer<typeof GameInput>;
export const GameUpdateInput = GameBase.partial();
export type GameUpdateInput = z.infer<typeof GameUpdateInput>;

const ProductBase = z.object({
  gameId: Id,
  name: Name,
  basePrice: MoneyString,
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
export const ProductInput = ProductBase.extend({
  active: ProductBase.shape.active.default(true),
  sortOrder: ProductBase.shape.sortOrder.default(0),
});
export type ProductInput = z.infer<typeof ProductInput>;
export const ProductUpdateInput = ProductBase.omit({ gameId: true }).partial();
export type ProductUpdateInput = z.infer<typeof ProductUpdateInput>;

export const SettingsInput = z.object({
  shopName: Name.optional(),
  merchantName: Name.optional(),
  defaultMarkupPercent: z.number().int().min(0).max(100).optional(),
  maxMarkupPercent: z.number().int().min(0).max(200).optional(),
  resellerDeposit: MoneyString.optional(),
  minWithdrawal: MoneyString.optional(),
});
export type SettingsInput = z.infer<typeof SettingsInput>;

/** Banner image: absolute https URL or a local /path (under apps/web/public). Link: local path only. */
export const ImageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((u) => /^https:\/\//i.test(u) || /^\/[A-Za-z0-9/_.-]+$/.test(u), "Use an https:// URL or a /path");
const BannerBase = z.object({
  title: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(160).optional(),
  imageUrl: ImageUrl,
  linkUrl: z.string().trim().max(300).refine((u) => u === "" || (u.startsWith("/") && !u.startsWith("//")), "Use a local path like /game/mlbb").optional(),
  buttonText: z.string().trim().max(30).optional(),
  sortOrder: z.number().int().min(0).max(1000),
  active: z.boolean(),
});
export const BannerInput = BannerBase.extend({
  sortOrder: BannerBase.shape.sortOrder.default(0),
  active: BannerBase.shape.active.default(true),
});
export type BannerInput = z.infer<typeof BannerInput>;
export const BannerUpdateInput = BannerBase.partial();
export type BannerUpdateInput = z.infer<typeof BannerUpdateInput>;

/** Footer contact numbers (§4.12). Empty string clears the value. */
export const ContactInput = z.object({
  contactTelegram: z.string().trim().max(80).optional(),
  contactPhone: z.union([z.literal(""), Phone]).optional(),
});
export type ContactInput = z.infer<typeof ContactInput>;

/** Customer (main store) → reseller self-serve upgrade (§4.13). Name/email come from the customer record, never the body. */
export const ResellerUpgradeInput = z.object({
  phone: Phone,
  storeName: Name,
  slug: SlugInput,
  /** Required unless the customer account is linked to Google. */
  password: Password.optional(),
});
export type ResellerUpgradeInput = z.infer<typeof ResellerUpgradeInput>;

export const MarkFailedInput = z.object({ reason: z.string().trim().min(2).max(200) });
export const AdminNoteInput = z.object({ note: z.string().trim().max(300).optional() });
export const RejectInput = z.object({ note: z.string().trim().min(2).max(300) });
export const StoreStatusInput = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });

export const OrderListQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  storeSlug: z.string().max(20).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const ChatInput = z.object({ message: z.string().min(1).max(1000) });

/** Chat API response shapes (client-safe mirrors of @shop/ai ChatResult/DecideResult, which client code may not import). */
export type AiChatResponse = {
  reply: string;
  pendingActions: { id: string; summary: string }[];
  quickReplies: { label: string; action: string }[];
};
export type AiDecisionResponse = {
  ok: boolean;
  message: string;
  attachments?: { qrDataUrl?: string; payUrl?: string; orderCode?: string; paymentId?: string; expiresAt?: string; amount?: string };
};
export const ActionDecisionInput = z.object({ decision: z.enum(["approve", "reject"]) });
```
### F.5c Env — `packages/core/src/env.ts`
```ts
import { z } from "zod";

/** Empty strings in .env mean "not set". */
const opt = () => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().optional());
const bool = (def: boolean) =>
  z.preprocess((v) => {
    if (typeof v !== "string" || v.trim() === "") return def;
    return ["1", "true", "yes", "on"].includes(v.trim().toLowerCase());
  }, z.boolean());

export const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  NODE_ENV: z.string().default("development"),

  AI_PROVIDER: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : "anthropic"),
    z.enum(["anthropic", "openai", "google", "openai-compatible"]),
  ),
  AI_API_KEY: opt(),
  AI_BASE_URL: opt(),
  AI_MODEL_CUSTOMER: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "claude-haiku-5-5"), z.string()),
  AI_MODEL_ADMIN: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "claude-haiku-5-5"), z.string()),

  // Host[:port] only — a scheme / trailing path is stripped (B.5). Offline local: set ROOT_DOMAIN=localhost:3000 in .env.
  ROOT_DOMAIN: z.preprocess(
    (v) =>
      typeof v === "string" && v.trim() !== ""
        ? v.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, "")
        : "fancy-affiliate-canon.ngrok-free.dev",
    z.string().min(1),
  ),
  PUBLIC_WEB_URL: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim().replace(/\/+$/, "") : "https://fancy-affiliate-canon.ngrok-free.dev"),
    z.string().url(),
  ),
  PUBLIC_PAY_BASE_URL: z.preprocess((v) => {
    if (typeof v !== "string" || v.trim() === "" || v.includes("YOUR_LAN_IP")) return undefined;
    return v;
  }, z.string().url().optional()),
  DEMO_AUTO_DELIVER: bool(true),

  GOOGLE_CLIENT_ID: opt(),
  GOOGLE_CLIENT_SECRET: opt(),
  GOOGLE_REDIRECT_URI: opt(),

  SMTP_HOST: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "smtp.gmail.com"), z.string()),
  SMTP_PORT: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : 465), z.number().int().positive()),
  SMTP_USER: opt(),
  SMTP_APP_PASSWORD: opt(),
  DEV_PRINT_OTP: bool(false),

  ADMIN_EMAIL: z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? v : "ahboy5518@gmail.com"), z.string().email()),
  ADMIN_PASSWORD: opt(),
  ADMIN_NOTIFY_EMAIL: opt(),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

/** Lazily parse process.env once. Throws a clear error naming the bad variable (never its value). */
export function getEnv(): Env {
  if (cached) return cached;
  const r = EnvSchema.safeParse(process.env);
  if (!r.success) {
    const names = r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration — ${names}`);
  }
  cached = r.data;
  return cached;
}

/** Base URL encoded into payment QR codes (falls back to PUBLIC_WEB_URL). */
export function payBaseUrl(): string {
  const e = getEnv();
  return (e.PUBLIC_PAY_BASE_URL ?? e.PUBLIC_WEB_URL).replace(/\/+$/, "");
}

export function isGoogleConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET && e.GOOGLE_REDIRECT_URI);
}

export function isSmtpConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.SMTP_USER && e.SMTP_APP_PASSWORD);
}

/** Emails/OTP codes are printed to the console instead of sent when DEV_PRINT_OTP=true or SMTP is not configured. */
export function shouldPrintMail(): boolean {
  // v2: Gmail is REQUIRED — print only when DEV_PRINT_OTP=true is set explicitly (local debugging).
  return getEnv().DEV_PRINT_OTP;
}

/** Admin alert address: ADMIN_NOTIFY_EMAIL, fallback ADMIN_EMAIL. */
export function adminNotifyEmail(): string {
  const e = getEnv();
  return e.ADMIN_NOTIFY_EMAIL ?? e.ADMIN_EMAIL;
}
```
### F.5d Client-safe entry — `packages/core/src/client.ts`
```ts
/**
 * Client-safe entry ("@shop/core/client"): types, zod schemas, presets, host helpers, errors.
 * Never imports @shop/db or node-only modules, so it can be used in "use client" components.
 */
export * from "./errors";
export * from "./types";
export * from "./presets";
export * from "./tenant";
```
### F.5e DbClient type — `packages/core/src/internal-types.ts`
```ts
import type { prisma, Prisma } from "@shop/db";

/** Either the root client or an interactive-transaction client. */
export type DbClient = typeof prisma | Prisma.TransactionClient;
```
### F.5f Shared core helpers (money, views) — `packages/core/src/internal.ts`
```ts
/**
 * Internal helpers shared by @shop/core services (Part F contract — paste verbatim). NOT exported from index.ts.
 * Money: Prisma.Decimal only — never Number/parseFloat on money. DTO money = string with 2 dp.
 */
import { Prisma } from "@shop/db";
import type { Banner, Customer, Payment, Store } from "@shop/db";
import { PRESETS } from "./presets";
import { payUrlFor, qrDataUrl } from "./qr";
import type {
  BannerView, CustomerDTO, InputPresetName, OrderStatusName, OrderView, PaymentStatusName, PaymentView, StoreOwnerView, StorePublic, StoreStatusName,
} from "./types";

export type Decimal = Prisma.Decimal;
export const Decimal = Prisma.Decimal;

// ───────────────────────── Money ─────────────────────────

/** Any money-ish value (Decimal, "1.50", or an integer for percent math) → Decimal. */
export function money(v: Prisma.Decimal | string | number): Prisma.Decimal {
  return v instanceof Prisma.Decimal ? v : new Prisma.Decimal(v);
}

/** Round half-up to 2 decimal places. */
export function roundMoney(v: Prisma.Decimal | string): Prisma.Decimal {
  return money(v).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Decimal → DTO string with exactly 2 dp ("1.65"). */
export function toMoney(v: Prisma.Decimal | string): string {
  return money(v).toFixed(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** base × (1 + percent/100), rounded half-up to 2 dp (§4.1). */
export function applyMarkup(base: Prisma.Decimal | string, percent: number): Prisma.Decimal {
  return roundMoney(money(base).mul(money(100 + percent)).div(100));
}

/** Allowed reseller price range for a product (§4.1): base ≤ price ≤ base × (1 + max%). */
export function priceRange(base: Prisma.Decimal | string, maxMarkupPercent: number): { min: Prisma.Decimal; max: Prisma.Decimal } {
  return { min: roundMoney(base), max: applyMarkup(base, maxMarkupPercent) };
}

// ───────────────────────── Misc ─────────────────────────

export function iso(d: Date): string {
  return d.toISOString();
}

export function isoOrNull(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

export function addSeconds(d: Date, seconds: number): Date {
  return new Date(d.getTime() + seconds * 1000);
}

/** Prisma unique-constraint violation (used for ledger idempotency via @@unique([type, refId])). */
export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError
    ? e.code === "P2002"
    : typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

/** "jo***@gmail.com" — never return a full email to places that don't need it. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const shown = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${shown}***@${domain}`;
}

// ───────────────────────── Stores ─────────────────────────

export function toStorePublic(s: Store): StorePublic {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    isMain: s.isMain,
    status: s.status as StoreStatusName,
    logoUrl: s.logoUrl,
    primaryColor: s.primaryColor,
    welcomeText: s.welcomeText,
    contactTelegram: s.contactTelegram,
    contactPhone: s.contactPhone,
  };
}

export function toStoreOwnerView(s: Store): StoreOwnerView {
  return { ...toStorePublic(s), notifyEachSale: s.notifyEachSale, ownerId: s.ownerId, createdAt: iso(s.createdAt) };
}

// ───────────────────────── Payments ─────────────────────────

/** Payment → PaymentView with pay URL + QR PNG data URL (§5). */
export async function toPaymentView(p: Payment): Promise<PaymentView> {
  const payUrl = payUrlFor(p.token);
  return {
    id: p.id,
    token: p.token,
    amount: toMoney(p.amount),
    expiresAt: iso(p.expiresAt),
    status: p.status as PaymentStatusName,
    payUrl,
    qrDataUrl: await qrDataUrl(payUrl),
  };
}

// ───────────────────────── Orders ─────────────────────────

/** Use this include on every Order query that is turned into an OrderView. */
export const orderViewInclude = {
  product: { select: { game: { select: { slug: true, inputPreset: true } } } },
  payment: { select: { id: true } },
  store: { select: { slug: true, name: true } },
  customer: { select: { email: true, name: true } },
} satisfies Prisma.OrderInclude;

export type OrderWithView = Prisma.OrderGetPayload<{ include: typeof orderViewInclude }>;

/**
 * Order → OrderView. `staff: true` adds basePrice/profit/store/customer label (admin or owning reseller only).
 * Customer views never contain basePrice or profit.
 */
export function toOrderView(o: OrderWithView, opts: { staff?: boolean } = {}): OrderView {
  const preset = o.product.game.inputPreset as InputPresetName;
  const view: OrderView = {
    id: o.id,
    code: o.code,
    storeId: o.storeId,
    productId: o.productId,
    productName: o.productName,
    gameSlug: o.product.game.slug,
    playerId: o.playerId,
    zoneId: o.zoneId,
    server: o.server,
    playerDisplay: PRESETS[preset].format({
      playerId: o.playerId ?? undefined,
      zoneId: o.zoneId ?? undefined,
      server: o.server ?? undefined,
    }),
    deliveryCode: o.deliveryCode,
    sellPrice: toMoney(o.sellPrice),
    status: o.status as OrderStatusName,
    failReason: o.failReason,
    paidAt: isoOrNull(o.paidAt),
    deliveredAt: isoOrNull(o.deliveredAt),
    createdAt: iso(o.createdAt),
    paymentId: o.payment?.id ?? null,
  };
  if (opts.staff) {
    view.basePrice = toMoney(o.basePrice);
    view.profit = toMoney(o.profit);
    view.storeSlug = o.store.slug;
    view.storeName = o.store.name;
    view.customerLabel = o.customer.email ? maskEmail(o.customer.email) : (o.customer.name ?? "Customer");
  }
  return view;
}

// ───────────────────────── Customers & banners ─────────────────────────

export function toCustomerDTO(c: Customer): CustomerDTO {
  return {
    id: c.id,
    storeId: c.storeId,
    name: c.name,
    email: c.email,
    avatarUrl: c.avatarUrl,
    hasPassword: !!c.passwordHash,
    hasGoogle: !!c.googleSub,
  };
}

export function toBannerView(b: Banner): BannerView {
  return {
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    imageUrl: b.imageUrl,
    linkUrl: b.linkUrl,
    buttonText: b.buttonText,
    sortOrder: b.sortOrder,
    active: b.active,
  };
}
```
### F.6 Core function signatures — create one stub file per block
```ts
// ═════════════════════════════════════════════════════════════════════════════
// packages/core/src — one file per block below (each block is self-contained: its own imports).
// In P2 create each file with these imports + exact signatures + JSDoc; every function body = `{ throw new Error("NOT_IMPLEMENTED"); }`
// (isStoreOpen: `{ return store.status === "ACTIVE"; }`; the two emails.ts consts are already complete stubs).
// Owners: WP1 = crypto, qr, settings, stores, catalog, banners, emails, notifications · WP2 = customers, staff, otp, auth, mail, oauth ·
// WP3 = resellers, wallet, orders, payments, reports, ailogs. Never change a signature.
//
// packages/core/src/index.ts:
//   export * from "./errors"; export * from "./types"; export * from "./presets";
//   export * from "./tenant"; export * from "./env"; export * from "./stores";
//   export * from "./crypto"; export * from "./qr"; export * from "./catalog";
//   export * from "./banners"; export * from "./customers"; export * from "./staff";
//   export * from "./resellers"; export * from "./orders"; export * from "./payments";
//   export * from "./wallet"; export * from "./reports"; export * from "./ailogs";
//   export * from "./notifications"; export * from "./emails"; export * from "./settings";
//   export * from "./mail"; export * from "./auth"; export * from "./otp"; export * from "./oauth";
//   export type { DbClient } from "./internal-types";
// (internal.ts is WP1's private helper module — not re-exported.)
// ═════════════════════════════════════════════════════════════════════════════

// ───────── stores.ts ─────────
import type { ContactInput, StoreOwnerView, StorePublic } from "./types";
/** Store by subdomain slug ("main" = admin store). null if not found. Any status. */
export async function getStoreBySlug(slug: string): Promise<StorePublic | null>;
/** The main store (slug "main", isMain). NOT_FOUND if the seed has not run. */
export async function getMainStore(): Promise<StorePublic>;
/** Store by id with owner-facing fields (notifyEachSale, ownerId, createdAt). NOT_FOUND. */
export async function getStoreById(storeId: string): Promise<StoreOwnerView>;
/** ACTIVE = accepts orders and shows the storefront. (Implemented in the stub: return store.status === "ACTIVE".) */
export function isStoreOpen(store: Pick<StorePublic, "status">): boolean;
/** Footer contact for a store (admin → main store id; reseller → own store id). "" clears a value. */
export async function updateStoreContact(storeId: string, input: ContactInput): Promise<StoreOwnerView>;

// ───────── crypto.ts ─────────
/** bcryptjs cost 10. */
export async function hashPassword(pw: string): Promise<string>;
/** bcrypt compare; false (never throws) on malformed hashes. */
export async function verifyPassword(pw: string, hash: string): Promise<boolean>;
/** Random hex (default 32 bytes → 64 chars). */
export function randomToken(bytes?: number): string;
/** "ORD-" + 6 random A-Z0-9. */
export function newOrderCode(): string;
/** sha256 hex (OTP hashes: sha256(code + JWT_SECRET)). */
export function sha256Hex(input: string): string;
/** Random numeric code (crypto.randomInt), default 6 digits. */
export function randomDigits(length?: number): string;

// ───────── qr.ts ─────────
/** PNG data URL. */
export async function qrDataUrl(text: string): Promise<string>;
/** PNG buffer. */
export async function qrPngBuffer(text: string): Promise<Buffer>;
/** payBaseUrl() + /pay/demo/<token>. */
export function payUrlFor(token: string): string;

// ───────── catalog.ts ─────────
import type { Prisma } from "@shop/db";
import type { AdminGameRow, AdminProductRow, CatalogGame, GameCategoryName, GameInput, GameUpdateInput, ProductInput, ProductUpdateInput } from "./types";
export type CatalogOptions = { includeBase?: boolean; category?: GameCategoryName; popularOnly?: boolean; search?: string };
/** Active games with ≥1 active product at this store's prices (§4.1), by sortOrder. includeBase = staff only. */
export async function getCatalog(storeId: string, opts?: CatalogOptions): Promise<CatalogGame[]>;
/** One active game by slug with store prices, or null. */
export async function getCatalogGame(storeId: string, slug: string, opts?: { includeBase?: boolean }): Promise<CatalogGame | null>;
/** Alias/name match ("price ml" → MLBB); longest match wins; short aliases (<4 chars) whole-word only. */
export async function findGameByText(storeId: string, text: string): Promise<CatalogGame | null>;
/** Store price + base price for a product (main → base; reseller → custom or default markup). NOT_FOUND. */
export async function getStorePrice(storeId: string, productId: string): Promise<{ price: Prisma.Decimal; basePrice: Prisma.Decimal }>;
/** Admin: all games incl. inactive, with products. */
export async function adminListGames(): Promise<AdminGameRow[]>;
/** Admin: one game with products. NOT_FOUND. */
export async function adminGetGame(id: string): Promise<AdminGameRow>;
/** Admin create (SLUG_TAKEN). */
export async function adminCreateGame(input: GameInput): Promise<AdminGameRow>;
/** Admin update (only fields sent). */
export async function adminUpdateGame(id: string, input: GameUpdateInput): Promise<AdminGameRow>;
/** Admin create product. */
export async function adminCreateProduct(input: ProductInput): Promise<AdminProductRow>;
/** Admin update product. */
export async function adminUpdateProduct(id: string, input: ProductUpdateInput): Promise<AdminProductRow>;

// ───────── banners.ts (NEW) ─────────
import type { BannerInput, BannerUpdateInput, BannerView } from "./types";
/** Banners of a store by sortOrder (activeOnly for the storefront). */
export async function listBanners(storeId: string, opts?: { activeOnly?: boolean }): Promise<BannerView[]>;
/** Create a banner in storeId (max 10 per store → VALIDATION). */
export async function createBanner(storeId: string, input: BannerInput): Promise<BannerView>;
/** Update — the banner must belong to storeId (else NOT_FOUND). */
export async function updateBanner(storeId: string, id: string, input: BannerUpdateInput): Promise<BannerView>;
/** Delete — the banner must belong to storeId (else NOT_FOUND). */
export async function deleteBanner(storeId: string, id: string): Promise<void>;

// ───────── customers.ts ─────────
import type { AccountView, CustomerDTO, SavedIds } from "./types";
/** Store-scoped login; UNAUTHORIZED on any mismatch (dummy-hash timing). */
export async function loginCustomer(storeId: string, email: string, password: string): Promise<CustomerDTO>;
/** Customer only if it belongs to storeId; else null. */
export async function getCustomer(storeId: string, customerId: string): Promise<CustomerDTO | null>;
/** Google-only customers add a password (INVALID_STATE if one exists). */
export async function setCustomerPassword(customerId: string, input: { password: string }): Promise<CustomerDTO>;
/** Account page (masked email). */
export async function getAccount(customerId: string): Promise<AccountView>;
/** Saved player ids per game slug. */
export async function getSavedIds(customerId: string): Promise<SavedIds>;
/** Remember ids for a game. */
export async function saveGameIds(customerId: string, gameSlug: string, ids: { playerId?: string; zoneId?: string; server?: string }): Promise<void>;

// ───────── staff.ts ─────────
import type { RoleName, StaffUserDTO } from "./types";
/** Email + password; UNAUTHORIZED on mismatch; storeId for resellers. */
export async function loginStaff(email: string, password: string): Promise<{ userId: string; role: RoleName; storeId?: string }>;
/** Current staff user (role + own store) or null. */
export async function getStaffUser(userId: string): Promise<StaffUserDTO | null>;

// ───────── resellers.ts ─────────
import type { StoreOwnerView } from "./types";
import type { BrandingInput, DepositStatusView, PaymentView, ResellerPriceRow, ResellerRegisterInput, ResellerRow, ResellerUpgradeInput, StoreStatusName } from "./types";
/** Regex + reserved + taken. */
export async function checkSlug(slug: string): Promise<{ available: boolean; reason?: string }>;
/** ONE tx: User(RESELLER, emailVerifiedAt, googleSub?) + Store(PENDING_PAYMENT) + Wallet(0,0) + Payment(RESELLER_DEPOSIT, +30 min). EMAIL_TAKEN / SLUG_TAKEN. Needs passwordHash or googleSub. */
export async function registerReseller(input: ResellerRegisterInput & { googleSub?: string }): Promise<{ userId: string; storeId: string; payment: PaymentView }>;
/** §4.13: main-store customer → reseller (name/email/googleSub from the customer row; password required unless googleSub). */
export async function upgradeCustomerToReseller(customerId: string, input: ResellerUpgradeInput): Promise<{ userId: string; storeId: string; payment: PaymentView }>;
/** Open deposit payment or a new one (store must be PENDING_PAYMENT). */
export async function regenerateDepositPayment(storeId: string): Promise<PaymentView>;
/** Store status + latest deposit payment. */
export async function getDepositStatus(storeId: string): Promise<DepositStatusView>;
/** Name/logo/color/welcome (subdomain fixed). */
export async function updateBranding(storeId: string, input: BrandingInput): Promise<StoreOwnerView>;
/** "Email me on every sale". */
export async function setNotifyEachSale(storeId: string, on: boolean): Promise<void>;
/** All active products with base/min/max/profit. */
export async function getResellerPrices(storeId: string): Promise<ResellerPriceRow[]>;
/** Bulk upsert; any row out of range → PRICE_OUT_OF_RANGE and nothing saved. */
export async function setResellerPrices(storeId: string, rows: { productId: string; price: string }[]): Promise<ResellerPriceRow[]>;
/** Admin list. */
export async function listResellers(filter?: { status?: StoreStatusName; search?: string }): Promise<ResellerRow[]>;
/** Admin Suspend/Activate (ACTIVE ↔ SUSPENDED only). */
export async function setStoreStatus(storeId: string, status: "ACTIVE" | "SUSPENDED"): Promise<void>;

// ───────── orders.ts ─────────
import type { CreateOrderInput, OrderStatusName, OrderView, PaymentView } from "./types";
/** ACTIVE store; preset validation; Order(PENDING_PAYMENT) + Payment(ORDER, +10 min); snapshot prices; profit 0 on main; saves ids. */
export async function createOrder(storeId: string, customerId: string, input: CreateOrderInput): Promise<{ order: OrderView; payment: PaymentView }>;
/** Own order by code (customer view) + payment. */
export async function getOrderForCustomer(customerId: string, code: string): Promise<OrderView & { payment: PaymentView | null }>;
/** Own recent orders (default 20). */
export async function listCustomerOrders(customerId: string, limit?: number): Promise<OrderView[]>;
/** Staff list (staff fields). */
export async function listOrders(filter: { storeId?: string; status?: OrderStatusName; limit?: number }): Promise<OrderView[]>;
/** PAID/PROCESSING → DELIVERED; PROFIT once; emails. */
export async function markDelivered(orderId: string): Promise<void>;
/** → FAILED + reason; emails; no profit. */
export async function markFailed(orderId: string, reason: string): Promise<void>;
/** FAILED → REFUNDED. */
export async function markRefunded(orderId: string): Promise<void>;
/** Worker: demo deliveries; returns count. */
export async function processDemoDeliveries(): Promise<number>;
/** Worker: expire stale payments/orders; returns count. */
export async function expireStale(): Promise<number>;

// ───────── payments.ts ─────────
import type { OrderStatusName, PaymentStatusName, PayPageView } from "./types";
/** Polling; every given scope field must match (customerId owns the order / storeId owns the payment). */
export async function getPaymentStatus(paymentId: string, scope: { customerId?: string; storeId?: string }): Promise<{ status: PaymentStatusName; orderStatus?: OrderStatusName }>;
/** Pay page data (merchantName from Settings). NOT_FOUND. */
export async function getPaymentByToken(token: string): Promise<PayPageView>;
/** Idempotent conditional confirm (see §4.2 step 7, §4.4 step 4). PAYMENT_EXPIRED. */
export async function confirmDemoPayment(token: string): Promise<PayPageView>;

// ───────── wallet.ts ─────────
import type { WalletView, WithdrawalStatusName, WithdrawalView } from "./types";
/** Both balances + last 100 ledger entries. */
export async function getWallet(storeId: string): Promise<WalletView>;
/** EARNINGS only; ≥ min; updateMany gte debit + ledger + email in one tx. */
export async function requestWithdrawal(storeId: string, input: { amount: string; method: string; accountInfo: string }): Promise<WithdrawalView>;
/** confirmSlug = slug; ACTIVE → CLOSING + DEPOSIT withdrawal + debit. */
export async function requestStoreClose(storeId: string, input: { method: string; accountInfo: string; confirmSlug: string }): Promise<WithdrawalView>;
/** Admin list (or a store's own). */
export async function listWithdrawals(filter?: { storeId?: string; status?: WithdrawalStatusName }): Promise<WithdrawalView[]>;
/** PENDING → PAID; DEPOSIT → store CLOSED. */
export async function markWithdrawalPaid(id: string, note?: string): Promise<void>;
/** PENDING → REJECTED + reversal (+ACTIVE for DEPOSIT). */
export async function rejectWithdrawal(id: string, note: string): Promise<void>;

// ───────── reports.ts ─────────
import type { ReportRange, SalesDayRow, SalesSummary, SuspiciousGroup, TopProductRow } from "./types";
export type ReportScope = { storeId?: string };
/** orders/byStatus by createdAt; revenue/profit DELIVERED by deliveredAt (Decimal). */
export async function salesSummary(scope: ReportScope, range: ReportRange): Promise<SalesSummary>;
/** Top by delivered count (default 5, max 50). */
export async function topProducts(scope: ReportScope, range: ReportRange, limit?: number): Promise<TopProductRow[]>;
/** Last N days, zero-filled, oldest first. */
export async function salesByDay(scope: ReportScope, days: number): Promise<SalesDayRow[]>;
/** ≥3 FAILED same playerId 24h; ≥5 unpaid same customer 1h. */
export async function findSuspiciousOrders(scope: ReportScope): Promise<SuspiciousGroup[]>;

// ───────── ailogs.ts (NEW) ─────────
export type AiLogRow = { id: string; actorType: "CUSTOMER" | "ADMIN" | "RESELLER"; actorId: string; storeId: string | null; input: string; output: string; source: string | null; flagged: boolean; createdAt: string };
/** Admin: last N (default 100) AI log rows, optional flagged filter. */
export async function listAiLogs(filter?: { flagged?: boolean; limit?: number }): Promise<AiLogRow[]>;

// ───────── notifications.ts ─────────
import type { DbClient } from "./internal-types";
import type { EmailType } from "./types";
export type NotifyInput = { target: "ADMIN" | "STORE_OWNER" | "CUSTOMER"; type: EmailType; storeId?: string; customerId?: string; data: Record<string, string> };
/** Resolve recipient + white-label sender, render template, insert Notification (use `tx` inside business transactions). Skip when no email.
 *  `data` keys per type = EMAIL_DATA_KEYS (types.ts). HELP_REQUEST goes to ADMIN (main store) or STORE_OWNER (reseller store). */
export async function notify(n: NotifyInput, tx?: DbClient): Promise<void>;
/** One BROADCAST per customer of the store with an email (max 200). Returns count. */
export async function enqueueBroadcast(storeId: string, subject: string, text: string): Promise<number>;
/** Worker: claim (FOR UPDATE SKIP LOCKED) ≤ limit unsent rows with attempts < 5, send, set sentAt. */
export async function sendPendingEmails(limit?: number): Promise<number>;

// ───────── emails.ts ─────────
import { EMAIL_TYPES, type EmailContext, type EmailType, type RenderedEmail } from "./types";
/** One template per EmailType → { subject, text, html } (HTML-escaped values; subject "… · {brand}"). */
export const EMAIL_TEMPLATES: Record<EmailType, (ctx: EmailContext) => RenderedEmail> = Object.fromEntries(
  EMAIL_TYPES.map((t) => [t, (): RenderedEmail => { throw new Error("NOT_IMPLEMENTED"); }]),
) as unknown as Record<EmailType, (ctx: EmailContext) => RenderedEmail>;
export function renderEmail(type: EmailType, ctx: EmailContext): RenderedEmail;
/** Sample data per type (worker preview script). */
export const EMAIL_SAMPLES: Record<EmailType, EmailContext> = {} as Record<EmailType, EmailContext>;

// ───────── settings.ts ─────────
import type { SettingsInput, SettingsView } from "./types";
/** Settings row 1 (upsert default). */
export async function getSettings(): Promise<SettingsView>;
/** Admin update; maxMarkup ≥ defaultMarkup (VALIDATION). */
export async function updateSettings(input: SettingsInput): Promise<SettingsView>;

// ───────── mail.ts ─────────
/** Gmail SMTP (smtp.gmail.com:465 secure). From "<fromName>" <SMTP_USER>. If shouldPrintMail() → print instead. Never log credentials. */
export async function sendMail(to: string, subject: string, text: string, html: string, fromName: string): Promise<void>;

// ───────── auth.ts ─────────
/** HMAC-SHA256(JWT_SECRET) signed payload with expiry: "base64url(payload).base64url(sig)". */
export function signPayload(data: Record<string, unknown>, ttlSeconds: number): string;
/** Timing-safe verify + expiry; data or null. */
export function verifyPayload<T extends Record<string, unknown>>(token: string | null | undefined): T | null;

// ───────── otp.ts ─────────
import type { CustomerDTO, StartEmailSignupInput } from "./types";
/** Hash password into payload, send code (direct sendMail). EMAIL_TAKEN. No account yet. */
export async function startEmailSignup(input: StartEmailSignupInput): Promise<{ otpId: string; resendAfter: number }>;
/** OTP scope: the row must match purpose (and storeId for customer rows) — a code from another store/flow is OTP_INVALID. */
export type OtpScope = { purpose: "CUSTOMER_SIGNUP" | "RESELLER_SIGNUP" | "PASSWORD_RESET"; storeId?: string; staff?: boolean };
/** Check code → create Customer in scope.storeId, or registerReseller with payload.extra {phone, storeName, slug} → THEN mark the code used (single use).
 *  A create error (EMAIL_TAKEN / SLUG_TAKEN) is thrown and leaves the code unused; unique email stops double accounts. */
export async function verifyEmailSignup(otpId: string, code: string, scope: OtpScope): Promise<
  { kind: "customer"; customer: CustomerDTO } | { kind: "reseller"; userId: string; storeId: string; slug: string }
>;
/** New code on the same row (lastSentAt + 60 s cooldown; ≤ 5 codes/email/hour via resendCount). Unknown/decoy id → same success shape. */
export async function resendOtp(otpId: string, scope: OtpScope): Promise<{ resendAfter: number }>;
/** ALWAYS returns an otpId (a random decoy id when the email doesn't exist or is rate-limited) — identical response either way. staff → User; else Customer in storeId. */
export async function startPasswordReset(email: string, scope: { storeId?: string; staff?: boolean }): Promise<{ otpId: string }>;
/** Verify a PASSWORD_RESET code in scope (staff vs storeId must match the row) and set the new bcrypt password. */
export async function completePasswordReset(otpId: string, code: string, newPassword: string, scope: { storeId?: string; staff?: boolean }): Promise<void>;

// ───────── oauth.ts ─────────
import type { CustomerDTO } from "./types";
export const OAUTH_COOKIE = "g_oauth";
export const GOOGLE_SIGNUP_COOKIE = "g_signup";
/** Google auth URL (openid email profile, PKCE, prompt=select_account) + signed state cookie value (600 s). OAUTH_FAILED if not configured. */
export async function googleStart(input: { kind: "customer" | "reseller"; storeSlug: string; next: string }): Promise<{ url: string; cookie: string }>;
/** Validate state + code + email_verified; customer → LinkToken + store SSO URL (any email, even the admin's — it is a Customer, never staff);
 *  reseller → staffSession or googleSignup profile; an ADMIN_EMAIL / ADMIN user on kind=reseller is refused (no staff session via Google). */
export async function googleCallback(input: { code: string; state: string; cookie: string }): Promise<{
  redirectTo: string;
  staffSession?: { userId: string; role: "RESELLER"; storeId?: string };
  googleSignup?: { sub: string; email: string; name: string };
}>;
/** Single-use, 60 s, store-bound (conditional usedAt update). */
export async function consumeSsoToken(storeId: string, token: string): Promise<CustomerDTO>;
```
### F.7 AI public API — `packages/ai/src/index.ts`
```ts
/** @shop/ai — public API (§8). Safe, provider-agnostic AI harness. WP4 moves the bodies to harness.ts / approval.ts. */

export type AiActor =
  | { type: "CUSTOMER"; customerId: string; storeId: string }
  | { type: "ADMIN"; userId: string }
  | { type: "RESELLER"; userId: string; storeId: string };

export type QuickReply = { label: string; action: string };

export type ChatResult = {
  reply: string;
  pendingActions: { id: string; summary: string }[];
  quickReplies: QuickReply[];
  flagged: boolean;
  source: "fastpath" | "model" | "fallback";
};

export type DecideResult = {
  ok: boolean;
  message: string;
  /** create_order approval returns all of these so the chat card can show the QR + live payment status. */
  attachments?: {
    qrDataUrl?: string;
    payUrl?: string;
    orderCode?: string;
    paymentId?: string;
    expiresAt?: string; // ISO
    amount?: string; // money string "4.40"
  };
};

/** One chat turn: sanitize → rate limit → fast path → model (tools) → log. Never throws for provider errors. */
export async function chat(input: { actor: AiActor; message: string }): Promise<ChatResult> {
  throw new Error("NOT_IMPLEMENTED");
}

/** Approve/reject a PendingAction created by a write tool. Re-validates everything from the DB row. */
export async function decideAction(input: { actor: AiActor; actionId: string; decision: "approve" | "reject" }): Promise<DecideResult> {
  throw new Error("NOT_IMPLEMENTED");
}
```
### F.9 Request proxy — `apps/web/src/proxy.ts`
```ts
import { NextResponse, type NextRequest } from "next/server";
import { parseStorePath, resolveHost } from "@shop/core/tenant";

/**
 * Next 16 request proxy — host parsing only, no DB (§2, §13).
 * - Invalid hosts fail closed (404), never mapped to the main store.
 * - `x-store-slug` / `x-store-base` are ALWAYS overwritten here; any client-supplied value is discarded.
 * - Path-based stores (public single domain, B.5): main host + /s/<slug>/<rest> → rewrite to /<rest> as store <slug>.
 * - Staff / payment routes exist only on the main store (never on a subdomain store or under /s/<slug>).
 */
const MAIN_ONLY_PREFIXES = [
  "/admin", "/dashboard", "/staff", "/reseller", "/pay",
  "/api/admin", "/api/reseller", "/api/auth", "/api/oauth", "/api/pay",
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function proxy(req: NextRequest) {
  const r = resolveHost(req.headers.get("host") ?? "");
  if (r.kind === "invalid") {
    return new NextResponse("Unknown host", { status: 404 });
  }

  const { pathname } = req.nextUrl;
  const headers = new Headers(req.headers);
  headers.delete("x-store-base");

  // Path-based store on the main host: /s/<slug>/<rest> renders /<rest> for store <slug>.
  if (r.kind === "main" && matchesPrefix(pathname, "/s")) {
    const p = parseStorePath(pathname);
    if (!p || MAIN_ONLY_PREFIXES.some((x) => matchesPrefix(p.rest, x)) || matchesPrefix(p.rest, "/s")) {
      return new NextResponse("Not found", { status: 404 });
    }
    headers.set("x-store-slug", p.slug);
    headers.set("x-store-base", p.base);
    const url = req.nextUrl.clone();
    url.pathname = p.rest;
    return NextResponse.rewrite(url, { request: { headers } });
  }

  if (r.kind === "store" && MAIN_ONLY_PREFIXES.some((p) => matchesPrefix(pathname, p))) {
    return new NextResponse("Not found", { status: 404 });
  }

  headers.set("x-store-slug", r.kind === "store" ? r.slug : "main");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```
### F.10 Sessions + role guards — `apps/web/src/lib/session.ts`
```ts
/**
 * Sessions (§2): jose JWT in httpOnly cookies, SameSite=Lax, 7 days, signed with JWT_SECRET.
 * - Staff cookie "sid" (main host): { sub: userId, role, storeId? }
 * - Customer cookie "cid_<slug>" (one per store — /s/<slug> stores share one host; host-only): { sub: customerId, storeId }
 * IDs NEVER come from request bodies — only from these cookies + the host.
 * Server-only module.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import {
  AppError,
  getCustomer,
  getEnv,
  getStaffUser,
  type StaffSession,
  type StorePublic,
} from "@shop/core";
import { getCurrentStore, getStoreSlug, isMainHost } from "./store";

const STAFF_COOKIE = "sid";
/** One customer cookie per store, so path-based stores on the same host never overwrite each other's login. */
const customerCookie = (slug: string): string => `cid_${slug}`;
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getEnv().JWT_SECRET);
}

function secureCookies(): boolean {
  return getEnv().PUBLIC_WEB_URL.startsWith("https://");
}

async function sign(payload: Record<string, unknown>, subject: string, ttl: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(secretKey());
}

async function verify(token: string | undefined): Promise<Record<string, unknown> | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function setCookie(name: string, value: string, maxAge: number): Promise<void> {
  const jar = await cookies();
  jar.set(name, value, { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge });
}

// ───────────────────────── generic short-lived cookies (OAuth state, Google signup) ─────────────────────────

/** httpOnly, SameSite=Lax cookie for short-lived server data (value should already be signed). */
export async function setShortCookie(name: string, value: string, maxAgeSeconds: number): Promise<void> {
  await setCookie(name, value, maxAgeSeconds);
}

export async function readCookie(name: string): Promise<string | null> {
  const jar = await cookies();
  return jar.get(name)?.value ?? null;
}

export async function deleteCookie(name: string): Promise<void> {
  const jar = await cookies();
  jar.set(name, "", { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge: 0 });
}

// ───────────────────────── staff ─────────────────────────

export async function getStaffSession(): Promise<StaffSession | null> {
  const p = await verify((await cookies()).get(STAFF_COOKIE)?.value);
  if (!p || typeof p.sub !== "string") return null;
  if (p.role !== "ADMIN" && p.role !== "RESELLER") return null;
  return { userId: p.sub, role: p.role, storeId: typeof p.storeId === "string" ? p.storeId : undefined };
}

export async function setStaffSession(s: StaffSession): Promise<void> {
  const token = await sign({ role: s.role, ...(s.storeId ? { storeId: s.storeId } : {}) }, s.userId, SESSION_TTL);
  await setCookie(STAFF_COOKIE, token, SESSION_TTL);
}

export async function clearStaffSession(): Promise<void> {
  await deleteCookie(STAFF_COOKIE);
}

/** Throws NOT_FOUND (404) on reseller hosts. */
export async function requireMainHost(): Promise<void> {
  if (!(await isMainHost())) throw new AppError("NOT_FOUND", "Not found", 404);
}

/** Admin API guard. Re-checks the role in the DB (a demoted/deleted user loses access immediately). */
export async function requireAdmin(): Promise<{ userId: string }> {
  await requireMainHost();
  const s = await getStaffSession();
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const user = await getStaffUser(s.userId);
  if (!user) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (user.role !== "ADMIN") throw new AppError("FORBIDDEN", "Admins only", 403);
  return { userId: user.id };
}

/** Reseller API guard. storeId comes from the DB (the user's own store), never from the request. */
export async function requireReseller(): Promise<{ userId: string; storeId: string }> {
  await requireMainHost();
  const s = await getStaffSession();
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const user = await getStaffUser(s.userId);
  if (!user) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  if (user.role !== "RESELLER" || !user.storeId) throw new AppError("FORBIDDEN", "Resellers only", 403);
  return { userId: user.id, storeId: user.storeId };
}

/** For admin server pages/layouts: redirects to /staff/login when not allowed. */
export async function requireAdminPage(): Promise<{ userId: string }> {
  let result: { userId: string } | null = null;
  try {
    result = await requireAdmin();
  } catch {
    result = null;
  }
  if (result) return result;
  // A logged-in reseller goes to their own area instead of looping through the login page.
  const s = await getStaffSession();
  redirect(s?.role === "RESELLER" ? "/dashboard" : "/staff/login?next=/admin");
}

/** For reseller server pages/layouts: redirects to /staff/login when not allowed (admins go to /admin). */
export async function requireResellerPage(): Promise<{ userId: string; storeId: string }> {
  let result: { userId: string; storeId: string } | null = null;
  try {
    result = await requireReseller();
  } catch {
    result = null;
  }
  if (result) return result;
  const s = await getStaffSession();
  redirect(s?.role === "ADMIN" ? "/admin" : "/staff/login?next=/dashboard");
}

// ───────────────────────── customers ─────────────────────────

/** Customer session for THIS store only (cookie storeId must equal store.id). */
export async function getCustomerSession(store: StorePublic): Promise<{ customerId: string; storeId: string } | null> {
  const p = await verify((await cookies()).get(customerCookie(store.slug))?.value);
  if (!p || typeof p.sub !== "string" || typeof p.storeId !== "string") return null;
  if (p.storeId !== store.id) return null;
  return { customerId: p.sub, storeId: p.storeId };
}

/** Sets the cookie of the CURRENT request's store (x-store-slug from the proxy). */
export async function setCustomerSession(c: { customerId: string; storeId: string }): Promise<void> {
  const token = await sign({ storeId: c.storeId }, c.customerId, SESSION_TTL);
  await setCookie(customerCookie(await getStoreSlug()), token, SESSION_TTL);
}

export async function clearCustomerSession(): Promise<void> {
  await deleteCookie(customerCookie(await getStoreSlug()));
}

/** Store of the current host. STORE_UNAVAILABLE (403) when missing or not ACTIVE. */
export async function requireStore(): Promise<StorePublic> {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") {
    throw new AppError("STORE_UNAVAILABLE", "This store is unavailable", 403);
  }
  return store;
}

/** Logged-in customer of this store (verified against the DB). UNAUTHORIZED (401) otherwise. */
export async function requireCustomer(store: StorePublic): Promise<{ customerId: string; storeId: string }> {
  const s = await getCustomerSession(store);
  if (!s) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const customer = await getCustomer(store.id, s.customerId);
  if (!customer) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  return s;
}
```
### F.11a Current store — `apps/web/src/lib/store.ts`
```ts
import { cache } from "react";
import { headers } from "next/headers";
import { getStoreBySlug, withStoreBase, type StorePublic } from "@shop/core";

/** Slug set by src/proxy.ts ("main" or the reseller subdomain). The proxy overwrites any client value. */
export async function getStoreSlug(): Promise<string> {
  const h = await headers();
  return h.get("x-store-slug") ?? "main";
}

export async function isMainHost(): Promise<boolean> {
  return (await getStoreSlug()) === "main";
}

/** "" (main store, subdomain stores) or "/s/<slug>" (path-based store, set by src/proxy.ts). */
export async function getStoreBase(): Promise<string> {
  const h = await headers();
  return h.get("x-store-base") ?? "";
}

/** Store-relative path → path for the current store ("/game/mlbb" → "/s/demo/game/mlbb"). Use for links AND redirect(). */
export async function storeHref(path: string): Promise<string> {
  return withStoreBase(await getStoreBase(), path);
}

/** Store for the current host (any status), or null if it does not exist. Cached per request. */
export const getCurrentStore = cache(async (): Promise<StorePublic | null> => {
  const slug = await getStoreSlug();
  return getStoreBySlug(slug);
});
```
### F.11b Route helpers — `apps/web/src/lib/api.ts`
```ts
/**
 * Route-handler helpers (§6 API rules, §9):
 * - errors → { error: { code, message } } with the right status
 * - state-changing requests must be JSON and same-origin (CSRF guard, A.4.1 #7)
 * - zod parsing for bodies and query strings
 * - in-memory rate limiting
 */
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type z } from "zod";
import { AppError, isAppError } from "@shop/core/client";

type RouteCtx<P> = { params: Promise<P> };

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function errorResponse(code: string, message: string, status: number): NextResponse {
  return json({ error: { code, message } }, status);
}

/** Origin (or Referer) host must equal the request host. Missing both → rejected. */
function assertSameOrigin(req: NextRequest): void {
  const host = req.headers.get("host");
  const source = req.headers.get("origin") ?? req.headers.get("referer");
  if (!host || !source) throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  let sourceHost: string;
  try {
    sourceHost = new URL(source).host;
  } catch {
    throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  }
  if (sourceHost.toLowerCase() !== host.toLowerCase()) {
    throw new AppError("FORBIDDEN", "Cross-site request blocked", 403);
  }
}

function assertJson(req: NextRequest): void {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("application/json")) {
    throw new AppError("VALIDATION", "Content-Type must be application/json", 415);
  }
}

/** Wrap a route handler: CSRF + JSON checks for unsafe methods, uniform error mapping. */
export function handle<P = Record<string, string>>(
  fn: (req: NextRequest, ctx: RouteCtx<P>) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: RouteCtx<P>): Promise<Response> => {
    try {
      if (UNSAFE_METHODS.has(req.method)) {
        assertSameOrigin(req);
        assertJson(req);
      }
      return await fn(req, ctx);
    } catch (e) {
      if (isAppError(e)) return errorResponse(e.code, e.message, e.status);
      if (e instanceof ZodError) {
        const first = e.issues[0];
        const where = first?.path?.length ? `${first.path.join(".")}: ` : "";
        return errorResponse("VALIDATION", `${where}${first?.message ?? "Invalid input"}`, 400);
      }
      // Next.js control-flow errors (redirect/notFound) must propagate.
      if (e && typeof e === "object" && "digest" in e && typeof (e as { digest: unknown }).digest === "string") {
        const digest = (e as { digest: string }).digest;
        if (digest.startsWith("NEXT_")) throw e;
      }
      console.error(`[api] ${req.method} ${req.nextUrl.pathname} failed:`, e instanceof Error ? e.message : "unknown error");
      return errorResponse("INTERNAL", "Something went wrong. Please try again.", 500);
    }
  };
}

/** Parse + validate a JSON body. Empty body is treated as {}. */
export async function parseJson<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  assertJson(req);
  let raw: unknown = {};
  const text = await req.text();
  if (text.trim()) {
    if (text.length > 100_000) throw new AppError("VALIDATION", "Request body too large", 413);
    try {
      raw = JSON.parse(text);
    } catch {
      throw new AppError("VALIDATION", "Invalid JSON body", 400);
    }
  }
  return schema.parse(raw);
}

/** Parse + validate the query string (single values only). */
export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.infer<S> {
  const obj: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    if (!(k in obj)) obj[k] = v;
  });
  return schema.parse(obj);
}

// ───────────────────────── rate limiting (in-memory, per process) ─────────────────────────
const buckets = new Map<string, number[]>();

/** Sliding-window limiter. Throws RATE_LIMITED (429) when `limit` hits occur within `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a minute and try again.", 429);
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "local";
}
```
### F.11c Client fetcher — `apps/web/src/lib/client/fetcher.ts`
```ts
/**
 * Typed browser fetch for our own JSON route handlers.
 * Errors come back as `{ error: { code, message } }`; they are shown with sileo.error and re-thrown as FetchError.
 * Client-safe: imports nothing from "@shop/core" (server) — only "@shop/core/client".
 * Path-based stores: on a page under /s/<slug>/…, "/api/…" is sent as "/s/<slug>/api/…" so the proxy resolves the right store.
 */
import { sileo } from "sileo";
import { parseStorePath, type ErrorCode } from "@shop/core/client";

/** Prefix our own /api calls with the current page's store base (/s/<slug>); unchanged everywhere else. */
function withPageStoreBase(url: string): string {
  if (typeof window === "undefined" || !url.startsWith("/api/")) return url;
  const p = parseStorePath(window.location.pathname);
  return p ? `${p.base}${url}` : url;
}

export class FetchError extends Error {
  constructor(
    public code: ErrorCode | "NETWORK" | "UNKNOWN",
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "FetchError";
  }
}

export type FetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Do not show a toast on error (caller handles it). Default false. */
  silent?: boolean;
};

type ErrorBody = { error?: { code?: string; message?: string } };

function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

export async function fetcher<T>(url: string, opts: FetchOptions = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  let res: Response;
  try {
    // ngrok-skip-browser-warning: API calls never get ngrok's free-plan interstitial page (B.5).
    const base = { accept: "application/json", "ngrok-skip-browser-warning": "1" };
    res = await fetch(withPageStoreBase(url), {
      method,
      headers: opts.body === undefined ? base : { ...base, "content-type": "application/json" },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (e) {
    if (isAbort(e)) throw e;
    const err = new FetchError("NETWORK", "Network error — check your connection", 0);
    if (!opts.silent) sileo.error({ title: err.message });
    throw err;
  }

  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const body = (data ?? {}) as ErrorBody;
    const code = (body.error?.code as ErrorCode | undefined) ?? "UNKNOWN";
    const message = body.error?.message ?? "Something went wrong";
    const err = new FetchError(code, message, res.status);
    if (!opts.silent) sileo.error({ title: message });
    throw err;
  }
  return data as T;
}

export const apiGet = <T>(url: string, opts?: Omit<FetchOptions, "method" | "body">) =>
  fetcher<T>(url, { ...opts, method: "GET" });

export const apiPost = <T>(url: string, body: unknown = {}, opts?: Omit<FetchOptions, "method" | "body">) =>
  fetcher<T>(url, { ...opts, method: "POST", body });
```
### F.11d Client formatting — `apps/web/src/lib/client/format.ts`
```ts
/** Display helpers shared by storefront client + server components. No float math on money. */
import type { OrderStatusName } from "@shop/core/client";

/** Money strings are displayed as-is ("1.65" → "$1.65"). */
export function money(amount: string): string {
  return `$${amount}`;
}

/** Money string → number for CHART AXES ONLY (Recharts needs numbers). Never use it for display, sums or comparisons. */
export function chartValue(s: string): number {
  return Number(s);
}

export const ORDER_STATUS_LABEL: Record<OrderStatusName, string> = {
  PENDING_PAYMENT: "Waiting for payment",
  PAID: "Paid",
  PROCESSING: "Processing",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

/** Up to two initials from a name, e.g. "Mobile Legends" → "ML". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}
```
### F.11e Client store base — `apps/web/src/lib/client/store-path.tsx`
```tsx
"use client";
/**
 * Store base path for client components (§2 path-based stores). StoreShell wraps the storefront in
 * <StoreBaseProvider base={await getStoreBase()}>. Outside a store (admin, dashboard, pay page) the base is "".
 */
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { withStoreBase } from "@shop/core/client";

const StoreBaseContext = createContext("");

export function StoreBaseProvider({ base, children }: { base: string; children: ReactNode }) {
  return <StoreBaseContext.Provider value={base}>{children}</StoreBaseContext.Provider>;
}

/** "" or "/s/<slug>". */
export function useStoreBase(): string {
  return useContext(StoreBaseContext);
}

/** href("/game/mlbb") → "/s/demo/game/mlbb" on path stores. Use for <Link href>, router.push/replace and chat chips. */
export function useStorePath(): (path: string) => string {
  const base = useStoreBase();
  return useCallback((path: string) => withStoreBase(base, path), [base]);
}
```
### F.12 package.json files, tsconfig, worker stub (F.8)
Write these files **directly** (no `npm init`, no per-package `npm install`). Versions are the ones that worked in the v1 build. Then run **one** `npm install` at the root.

**`package.json`** (root)
```json
{
  "name": "topup-shop",
  "version": "1.0.0",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "typecheck": "npm run typecheck --workspaces --if-present",
    "check:rules": "node scripts/check-rules.mjs",
    "build": "npm run build -w web",
    "dev:web": "npm run dev -w web",
    "dev:worker": "npm run dev -w worker",
    "db:migrate": "npm exec -w @shop/db -- prisma migrate dev",
    "db:seed": "npm exec -w @shop/db -- prisma db seed",
    "db:generate": "npm exec -w @shop/db -- prisma generate"
  },
  "devDependencies": { "@types/node": "^26.6.11", "tsx": "^4.23.15", "typescript": "^5.9.3" }
}
```

**`packages/db/package.json`**
```json
{
  "name": "@shop/db",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "typecheck": "tsc --noEmit", "generate": "prisma generate", "migrate": "prisma migrate dev", "seed": "prisma db seed" },
  "dependencies": {
    "@prisma/adapter-pg": "^7.10.1", "@prisma/client": "^7.10.1", "bcryptjs": "^3.0.3", "dotenv": "^18.0.10", "pg": "^8.23.1", "zod": "^4.6.7"
  },
  "devDependencies": { "@types/bcryptjs": "^2.4.6", "@types/pg": "^8.23.1", "prisma": "^7.10.1" }
}
```

**`packages/core/package.json`**
```json
{
  "name": "@shop/core",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "exports": { ".": "./src/index.ts", "./tenant": "./src/tenant.ts", "./client": "./src/client.ts" },
  "scripts": { "typecheck": "tsc --noEmit" },
  "dependencies": {
    "@shop/db": "*", "arctic": "^3.7.0", "bcryptjs": "^3.0.3", "nodemailer": "^10.6.3", "qrcode": "^1.5.4", "zod": "^4.6.7"
  },
  "devDependencies": { "@types/bcryptjs": "^2.4.6", "@types/nodemailer": "^8.0.2", "@types/qrcode": "^1.5.6" }
}
```

**`packages/ai/package.json`**
```json
{
  "name": "@shop/ai",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "typecheck": "tsc --noEmit" },
  "dependencies": {
    "@ai-sdk/anthropic": "^4.0.114", "@ai-sdk/google": "^4.0.132", "@ai-sdk/openai": "^4.0.129", "@ai-sdk/openai-compatible": "^3.0.99",
    "@shop/core": "*", "@shop/db": "*", "ai": "^7.1.0", "zod": "^4.6.7"
  }
}
```

**`apps/worker/package.json`**
```json
{
  "name": "worker",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch --env-file=../../.env src/index.ts",
    "start": "tsx --env-file=../../.env src/index.ts",
    "preview-emails": "tsx --env-file=../../.env src/preview-emails.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": { "@shop/core": "*", "@shop/db": "*" }
}
```

**`apps/web/package.json`** — keep the template's file; set `"name": "web"`; delete scripts `prepare`, `lint:fix`; make sure `"start": "next start -p 3000"` exists (C.6 "Public"); delete dependencies `sonner`, `@tanstack/react-query`, `@tanstack/react-query-devtools`; **add** these dependencies (edit the JSON, don't install one by one):
```json
"@assistant-ui/react": "^0.15.38",
"@assistant-ui/react-markdown": "^0.14.26",
"sileo": "^0.1.6",
"lucide-react": "^1.87.0",
"react-hook-form": "^7.92.0",
"@hookform/resolvers": "^7.0.10",
"jose": "^6.2.19",
"@shop/core": "*",
"@shop/ai": "*",
"@shop/db": "*"
```
(`next`, `react`, `next-themes`, `@tanstack/react-table`, `recharts`, `zod` already come with the template.)

**`tsconfig.json`** for `packages/db`, `packages/core`, `packages/ai`, `apps/worker` (db also includes `"prisma/**/*.ts", "prisma.config.ts"`):
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "types": ["node"], "noEmit": true },
  "include": ["src/**/*.ts"]
}
```

**`apps/worker/src/index.ts`** (F.8, stub until WP5): `console.log("worker starting");`

**`.gitignore`**: `.env`, `node_modules`, `.next`, `packages/db/src/generated`, `*.tsbuildinfo`, `next-env.d.ts`

### F.12a TS base config — `tsconfig.base.json`
```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "allowImportingTsExtensions": false,
    "forceConsistentCasingInFileNames": true,
    "noUncheckedIndexedAccess": false
  }
}
```
### F.12b Docker compose — `docker-compose.yml`
```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: shop
      POSTGRES_DB: shop
    ports: ["5433:5432"]  # host 5433 (5432 often taken by other projects)
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U shop -d shop"]
      interval: 3s
      timeout: 3s
      retries: 20

  # one-shot: installs Linux node_modules inside Docker + prisma generate
  deps:
    profiles: ["app"]
    build: { context: ., dockerfile: Dockerfile.dev }
    command: sh -c "npm install && npm exec -w @shop/db -- prisma generate"
    volumes: &appvols
      - .:/app
      - node_modules:/app/node_modules
      - /app/apps/web/node_modules
      - /app/apps/web/.next
      - /app/apps/worker/node_modules

  web:
    profiles: ["app"]
    build: { context: ., dockerfile: Dockerfile.dev }
    command: npm run dev -w web -- -H 0.0.0.0 -p 3000
    env_file: .env
    environment:
      DATABASE_URL: postgresql://shop:shop@postgres:5432/shop
      WATCHPACK_POLLING: "true"
    ports: ["3000:3000"]
    volumes: *appvols
    extra_hosts: ["host.docker.internal:host-gateway"]
    depends_on:
      postgres: { condition: service_healthy }
      deps: { condition: service_completed_successfully }

  worker:
    profiles: ["app"]
    build: { context: ., dockerfile: Dockerfile.dev }
    command: npm run dev -w worker
    env_file: .env
    environment:
      DATABASE_URL: postgresql://shop:shop@postgres:5432/shop
    volumes: *appvols
    extra_hosts: ["host.docker.internal:host-gateway"]
    depends_on:
      postgres: { condition: service_healthy }
      deps: { condition: service_completed_successfully }

volumes:
  pgdata:
  node_modules:
```
### F.12c Dockerfile.dev — `Dockerfile.dev`
```dockerfile
FROM node:22-alpine
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
```
### F.12d Env template — `.env.example`
```bash
# Database — host commands use localhost:5433; docker-compose overrides this for containers (postgres:5432)
DATABASE_URL=postgresql://shop:shop@localhost:5433/shop

# Security — random 32-byte base64 (the setup agent generates it):
# node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
JWT_SECRET=

# AI — any provider (anthropic | openai | google | openai-compatible). OPTIONAL:
# empty AI_API_KEY = model replies disabled; fast-path answers and menu buttons still work.
AI_PROVIDER=anthropic
AI_API_KEY=
# Needed for openai-compatible, e.g. https://openrouter.ai/api/v1
AI_BASE_URL=
AI_MODEL_CUSTOMER=claude-haiku-5-5
# Upgrade to claude-sonnet-5-5 only if needed
AI_MODEL_ADMIN=claude-haiku-5-5

# URLs — public ngrok domain (B.5). Reseller stores: https://fancy-affiliate-canon.ngrok-free.dev/s/<slug>
# Offline local only: ROOT_DOMAIN=localhost:3000, PUBLIC_WEB_URL=http://localhost:3000 (+ the localhost GOOGLE_REDIRECT_URI)
# ROOT_DOMAIN = host only (no https://)
ROOT_DOMAIN=fancy-affiliate-canon.ngrok-free.dev
PUBLIC_WEB_URL=https://fancy-affiliate-canon.ngrok-free.dev
# Empty = QR codes use PUBLIC_WEB_URL (any phone, any network). LAN-only alternative: http://192.168.1.10:3000
PUBLIC_PAY_BASE_URL=

# Demo (change BOTH passwords before sharing the public URL, then `npm run db:seed` — the seed re-applies them)
DEMO_AUTO_DELIVER=true
ADMIN_EMAIL=ahboy5518@gmail.com
ADMIN_PASSWORD=sethadmin
# Password of the seeded demo reseller + demo customer
DEMO_PASSWORD=sethadmin
# REQUIRED: where admin alert emails go
ADMIN_NOTIFY_EMAIL=

# Google login — REQUIRED (Google Cloud Console → OAuth client, Web)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback

# Gmail SMTP (App Password, 16 chars, no spaces) — REQUIRED: OTP codes + all notification emails
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_APP_PASSWORD=
# Must stay false: emails are really sent. (true only prints them to the console.)
DEV_PRINT_OTP=false
```
### F.13 Rules checker — `scripts/check-rules.mjs`
```js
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
```

— End of BUILD_PROMPT.md (v2) —
