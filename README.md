# Game Top-up Shop + Reseller Platform (demo)

A web-only game top-up shop for Cambodia with a white-label reseller platform.

- 18 games (mobile, PC, gift cards) loaded from `seed-data/catalog.json`.
- KHQR **demo** payment (not real KHQR / Bakong): the QR always pays the Admin's demo merchant, and a "Simulate scan (demo)" button stands in for a phone.
- **Demo** delivery: the worker marks paid orders as delivered (no real top-up provider). Player ID `00000` fails on purpose; vouchers get a fake `DEMO-XXXX-XXXX-XXXX` code.
- Resellers: a $5 signup deposit is kept as **Wallet (deposit)** and refunded when they close the store; profit goes to **Earnings** (withdrawable). There is no wallet top-up.
- Login: **Continue with Google** or email + password with a 6-digit OTP at signup (sent through Gmail).
- Customers can upgrade themselves to reseller ("Become a reseller", main store only).
- Email-only notifications, sent by a small worker from an outbox table.
- AI assistant for customers, admin and resellers with a safety harness (fast path first, every change needs **Approve**, never moves money).

> This is a demo. Payments and deliveries are simulated. Do not use it to take real money.

## Monorepo

```
apps/web        Next.js 16 (Kiranism starter): storefront, admin, reseller dashboard, API
apps/worker     Node worker: demo delivery, payment expiry, email sender
packages/db     Prisma 7 schema, client, seed            (@shop/db)
packages/core   Business logic, zod schemas, emails       (@shop/core)
packages/ai     AI harness, tools, prompts               (@shop/ai)
scripts/check-rules.mjs   project rule checker
seed-data/catalog.json    games, packages, banners, image URLs
```

## Requirements

- Node.js 22+ and npm
- Docker (for Postgres; host port **5433**)
- A Google Cloud OAuth client (Web) and a Gmail account with an App Password
- Optional: an AI provider API key with tool calling (Anthropic, OpenAI, Google or any OpenAI-compatible endpoint)
- Optional, for public access: an ngrok account with a reserved domain

## Setup

```bash
cp .env.example .env          # then fill in the keys listed below (never commit .env)
npm install
docker compose up -d postgres # Postgres on localhost:5433
npm run db:migrate            # prisma migrate dev
npm run db:generate           # prisma generate (Prisma 7 does not generate during migrate)
npm run db:seed               # 18 games, 71 packages, 3 banners, demo accounts
```

Generate `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Environment (`.env`)

There is one `.env` at the repo root, used by the web app, the worker and Prisma. `.env.example` is the template and documents every key. This README lists key **names only**; put values only in `.env`.

| Key(s) | Required? | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Host commands use `localhost:5433`; Docker containers override it to `postgres:5432`. |
| `JWT_SECRET` | Yes | Random 32-byte base64 (command above). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Yes | Google Cloud Console, OAuth client of type Web application (see below). |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | Yes | Gmail address + 16-character App Password (no spaces). `SMTP_HOST` / `SMTP_PORT` default to Gmail SSL (465). |
| `ADMIN_NOTIFY_EMAIL` | Yes | Where admin alert emails go. |
| `DEV_PRINT_OTP` | Keep `false` | `false` = emails are really sent; `true` only prints them to the console (local debugging). |
| `ROOT_DOMAIN`, `PUBLIC_WEB_URL` | Preset | Public ngrok domain by default (see "Public access"). For offline local work use `localhost:3000` / `http://localhost:3000`. |
| `PUBLIC_PAY_BASE_URL` | Optional | Empty = QR codes use `PUBLIC_WEB_URL`. LAN-only alternative: your PC's LAN IP, e.g. `http://192.168.1.10:3000`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_PASSWORD` | Defaults | Seeded admin + demo account passwords. Change before sharing any public URL. |
| `DEMO_AUTO_DELIVER` | Default `true` | Worker auto-delivers paid demo orders. |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL_CUSTOMER`, `AI_MODEL_ADMIN` | Optional | Empty `AI_API_KEY` = model replies disabled; fast-path answers and menu buttons still work. |

### Google login (OAuth client)

console.cloud.google.com → create a project → **OAuth consent screen**: External, app name, support + developer email, scopes `openid email profile`, add your Google accounts as **Test users** → **Credentials → Create OAuth client ID → Web application**:

- Authorized JavaScript origins: `http://localhost:3000` and `https://fancy-affiliate-canon.ngrok-free.dev`
- Authorized redirect URIs: `http://localhost:3000/api/oauth/google/callback` and `https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback`

The app uses the single `GOOGLE_REDIRECT_URI` from `.env` for every store; after login it sends users back to the store they came from. Google rejects nip.io / raw IP redirect URIs. Console changes can take a few minutes.

### Gmail App Password

myaccount.google.com → Security → turn on 2-Step Verification → search "App passwords" → create one → copy the 16 characters without spaces into `SMTP_APP_PASSWORD`. Personal Gmail sends about 500 emails/day; the first emails may land in Spam. If the App Password leaks, delete it and create a new one.

## Run

While developing (two terminals):

```bash
docker compose up -d postgres
npm run dev -w web       # http://localhost:3000
npm run dev -w worker    # demo delivery (3 s), payment expiry (30 s), email outbox (5 s)
```

Everything in Docker:

```bash
docker compose --profile app up --build
```

Production mode / public: see "Public access (ngrok)" below.

Other commands:

```bash
npm run typecheck                  # all workspaces
npm run check:rules                # project rule checker
npm run build                      # production build of the web app
npm run preview-emails -w worker   # print every email template with sample data (never sends)
npm run db:seed                    # re-seed (also re-applies ADMIN_PASSWORD / DEMO_PASSWORD)
```

### Worker

`apps/worker` runs three jobs, each skipping a tick while its previous run is still going:

| Job | Every | What |
|---|---|---|
| demo deliveries | 3 s (only if `DEMO_AUTO_DELIVER=true`) | PAID orders older than 5 s → PROCESSING → DELIVERED (Player ID `00000` → FAILED) |
| expire stale | 30 s | PENDING payments past expiry → EXPIRED, their orders → EXPIRED |
| send emails | 5 s | Sends up to 20 outbox emails per tick, at most 5 attempts each |

It stops cleanly on SIGINT / SIGTERM (waits up to 10 s for running jobs, then disconnects from the database). Logs are one line per event and never contain email bodies, codes or secrets.

## URLs and demo accounts

| What | Public (ngrok) | Local |
|---|---|---|
| Main store | `https://fancy-affiliate-canon.ngrok-free.dev` | `http://localhost:3000` |
| Demo reseller store | `https://fancy-affiliate-canon.ngrok-free.dev/s/demo` | `http://demo.localhost:3000` or `http://localhost:3000/s/demo` |
| Staff login | `https://fancy-affiliate-canon.ngrok-free.dev/staff/login` | `http://localhost:3000/staff/login` |
| Admin panel | `https://fancy-affiliate-canon.ngrok-free.dev/admin` | `http://localhost:3000/admin` |
| Reseller dashboard | `https://fancy-affiliate-canon.ngrok-free.dev/dashboard` | `http://localhost:3000/dashboard` |
| Customer login | `…/login` (main store) or `…/s/demo/login` (demo store) | `http://localhost:3000/login`, `http://demo.localhost:3000/login` |

Any reseller store is public at `https://fancy-affiliate-canon.ngrok-free.dev/s/<slug>`.

**Seeded demo accounts — LOCAL-DEMO DEFAULTS ONLY.** The passwords come from `ADMIN_PASSWORD` / `DEMO_PASSWORD` in `.env`; both default to `sethadmin` in `.env.example`. **Change both before sharing the public URL**, then run `npm run db:seed` (the seed re-applies them).

| Role | Login page | Email | Password |
|---|---|---|---|
| Admin | `/staff/login` → `/admin` | `ahboy5518@gmail.com` (`ADMIN_EMAIL`) | `ADMIN_PASSWORD` (local default `sethadmin`) |
| Demo reseller (store `demo`) | `/staff/login` → `/dashboard` | `ahboy5519@gmail.com` | `DEMO_PASSWORD` (local default `sethadmin`) |
| Demo customer | `/login` or `/s/demo/login` | `ahboy551819@gmail.com` | `DEMO_PASSWORD` (local default `sethadmin`) |

## Demo script

Run the web app and the worker first. Nothing here is real money or a real top-up.

- **(a)** Buy Mobile Legends (MLBB): pick a package, enter Player ID + Zone ID → checkout → **Simulate scan (demo)** → the order goes Paid → Delivered.
- **(b)** Buy with Player ID `00000` → order Failed → as admin, open `/admin/orders` and **Refund** it.
- **(c)** Buy a Steam voucher → the delivered order shows a `DEMO-XXXX-XXXX-XXXX` code.
- **(d)** Buy Genshin Impact → choose the server from the server select.
- **(e)** Reseller signup at `/reseller/register` → pay the $5 deposit (demo) → in `/dashboard` set branding, banners, contact and prices.
- **(f)** Buy on that reseller's store → reseller Earnings go up → request a withdrawal → admin marks it paid in `/admin/withdrawals`.
- **(g)** **Continue with Google** on `demo.localhost:3000` → you come back logged in at `…/s/demo`.
- **(h)** Check your inbox: order paid / delivered / failed, new reseller, store live, new sale, withdrawal emails.
- **(i)** AI chat: "price ml", then "I have $5 for MLBB" → **Approve** → a live QR payment card appears in the chat.
- **(j)** Try a prompt injection in the chat → it is flagged in `/admin/ai-logs`.
- **(k)** As a reseller, **Close store** → deposit refund request → admin pays it.
- **(l)** As a customer on the main store, **Become a reseller** (upgrade).
- **(m)** Public: open `https://fancy-affiliate-canon.ngrok-free.dev/s/demo` on a phone (mobile data) → log in → buy → scan the QR.

## Public access (ngrok)

One public domain serves everything: main store `/`, every reseller store at `/s/<slug>`, `/admin`, `/dashboard`, and the pay page + QR. Free ngrok cannot serve subdomains, so reseller stores are path-based on the public URL. All generated links (emails, dashboard "store URL", Google login return) use the `/s/<slug>` form.

1. **`.env` values** (public, not secrets — already the defaults in `.env.example`):

   ```
   ROOT_DOMAIN=fancy-affiliate-canon.ngrok-free.dev
   PUBLIC_WEB_URL=https://fancy-affiliate-canon.ngrok-free.dev
   GOOGLE_REDIRECT_URI=https://fancy-affiliate-canon.ngrok-free.dev/api/oauth/google/callback
   PUBLIC_PAY_BASE_URL=
   ```

   `ROOT_DOMAIN` is the host only (no `https://`, no trailing `/`). `PUBLIC_WEB_URL` and `GOOGLE_REDIRECT_URI` are full `https://` URLs. Leave `PUBLIC_PAY_BASE_URL` empty so QR codes use the public URL and any phone on any network can scan them.

2. **Change the demo passwords** — set strong `ADMIN_PASSWORD` and `DEMO_PASSWORD` in `.env`, then:

   ```bash
   npm run db:seed
   ```

3. **Google Console:** the ngrok origin and redirect URI must be in the OAuth client (see "Google login" above). OAuth consent screen → **Publish app** ("In production"); while it stays in "Testing", only the listed test users can use Google login. `openid email profile` are non-sensitive scopes, so no Google verification is needed.

4. **Run in production mode** (faster, no dev error overlay):

   ```bash
   docker compose up -d postgres
   npm run build
   npm run start -w web       # port 3000
   npm run start -w worker    # second terminal
   ```

   Rebuild (`npm run build`) after any code change.

5. **Start ngrok** (third terminal):

   ```bash
   ngrok http --url=fancy-affiliate-canon.ngrok-free.dev 3000
   ```

   Older ngrok agents use `--domain=` instead of `--url=`. **Never add `--host-header=rewrite`** — the app reads the Host header for store resolution and for the same-origin (CSRF) check.

6. **Share the URLs:**
   - Main store: `https://fancy-affiliate-canon.ngrok-free.dev`
   - Demo reseller store: `https://fancy-affiliate-canon.ngrok-free.dev/s/demo` (any store: `/s/<slug>`)
   - Staff: `https://fancy-affiliate-canon.ngrok-free.dev/staff/login`, `/admin`, `/dashboard`

Notes:

- Free ngrok shows visitors a one-time "You are about to visit…" page; they click **Visit Site** once.
- The laptop, Docker, the web app, the worker and ngrok must all stay running.
- Gmail sends about 500 emails/day. Public AI chat spends your `AI_API_KEY` credits (customers must log in; 10 messages/min each).
- Local use still works (`localhost:3000`, `demo.localhost:3000`, `localhost:3000/s/demo`), but QR/pay links, emails and Google login point to the ngrok URL. For fully offline local work set `ROOT_DOMAIN=localhost:3000`, `PUBLIC_WEB_URL=http://localhost:3000` and the localhost `GOOGLE_REDIRECT_URI`.

## Security notes

- Secrets live only in `.env`, which is git-ignored. Never commit it; `.env.example` contains no secrets.
- If a secret (Google client secret, Gmail App Password, AI key, `JWT_SECRET`) is ever exposed, rotate it at the provider and update `.env`.
- The seeded passwords are local-demo defaults; change them before anyone else can reach the app.

## Credits and notices

- UI base: [Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) — MIT License (see `apps/web/LICENSE`).
- Game names, logos, icons and screenshots referenced by the image URLs in `seed-data/catalog.json` are trademarks of their respective owners. They are used only to illustrate this local demo; this project is not affiliated with or endorsed by them. The admin can change every image URL.
- Payments (KHQR) and deliveries are simulated for demonstration only.
