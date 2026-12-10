<div align="center">

<img src="public/Monzo-Emblem-Light.png" alt="Monzo" width="64" />

# 1p Challenge Calculator

*Monzo-inspired savings calculator*

[![CI](https://github.com/Hum2a/monzo-1p-challenge-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/Hum2a/monzo-1p-challenge-calculator/actions/workflows/ci.yml)
[![Deploy](https://github.com/Hum2a/monzo-1p-challenge-calculator/actions/workflows/deploy-cloudflare.yml/badge.svg)](https://github.com/Hum2a/monzo-1p-challenge-calculator/actions/workflows/deploy-cloudflare.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-orange?logo=cloudflare)](https://workers.cloudflare.com/)

A production-ready web app for the **1p Accumulator / Penny Challenge** savings plan. Calculate deposits for any date range, month, or custom period—with Monzo branding, mobile-first design, and optional account saving.

*[Report Bug](../../issues) · [Request Feature](../../issues) · [Contributing](CONTRIBUTING.md)*

</div>

---

## Features

- **3 modes:** Next N days, Month, Custom range  
- **Anonymous:** Use immediately with localStorage  
- **Account:** Sign in via magic link to save states to DB  
- **Save/Load:** Up to 10 saved states per user  
- **PWA:** Installable on mobile  

## Quick Start

```bash
npm install
cp .env.example .env.local
cp .dev.vars.example .dev.vars
# Edit .env.local and .dev.vars with your values
npm run db:generate
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Accounts and saved plans

Choose **Sign in to save**, enter your email, and open the sign-in link. The first sign-in creates your account. After setting up your challenge, choose **Save to account**. **My account** shows the monthly savings total for a saved plan and month, including saved rate changes. It uses your browser sign-in.

### Local Cloudflare preview

To run the app in the Cloudflare Workers runtime locally (closer to production):

```bash
npm run preview
```

Uses `.dev.vars` for secrets (copy from `.dev.vars.example`).

## Ask a bot for a monthly savings total

The `monthly_savings` MCP tool uses the same monthly calculation as the app and returns integer pence and a formatted GBP total. It defaults to the current calendar month in Europe/London, starting on 1 January of the target year, with a 364-day challenge and a 1p daily increment. You can supply a different start date, length, increment, or mid-challenge rate change in your prompt. The tool calculates from the settings supplied in the prompt and has no access to saved plans or bank accounts.

> Use the 1p Challenge tool to tell me how much to set aside in February 2027. My challenge starts on 15 January 2027, lasts 365 days, and uses the 1p rate.

| Bot | Setup |
|---|---|
| Codex | Run `npm install` using Node.js 22 or later and start a new chat from the trusted project. `.codex/config.toml` registers `penny_challenge`. Use `codex mcp list` to confirm. |
| Claude Code | From the project root, start Claude Code and approve `penny_challenge` from `.mcp.json` when prompted. Run `/mcp` to check it. The local server uses the same Node.js and npm setup as Codex. |
| Grok Bot | After the app is deployed with `/api/mcp`, choose **Connect apps → Add a custom connector → Remote HTTPS**. Name it **1p Challenge**, set the server URL to `https://monzo-1p-challenge-calculator.online/api/mcp`, leave auth and headers blank, and choose **Add plugin**. |

The remote endpoint is a public, read-only Streamable HTTP server. Codex and Claude Code use the same tools over local standard input/output. The project uses `@modelcontextprotocol/sdk` to provide both transports, protocol handling, and schema validation.

### Bot reminders

Use the following wording in whichever bot should deliver the reminder. Include custom challenge settings if you use them.

> At 9 am Europe/London on the first day of every month, use the 1p Challenge `monthly_savings` tool to calculate this calendar month's savings transfer. Tell me the month, GBP amount, and challenge settings used in this chat. If the tool is unavailable, tell me the calculation could not be verified.

- In **Codex**, use a scheduled task in the project chat. Keep the computer on and the app running for the local tool. [Codex scheduled tasks](https://learn.chatgpt.com/docs/automations?surface=app)
- In **Claude Code**, use a local scheduled task in Claude Desktop's **Code → Scheduled** view. For a cloud scheduled task, add the deployed HTTPS endpoint as a custom connector and select it in the task. [Claude connectors](https://claude.ai/customize/connectors) · [Claude Code cloud scheduled tasks](https://code.claude.com/docs/en/routines)
- In **Grok Bot**, run the sample prompt once after adding the connector, then send the reminder prompt in the same bot chat and verify the schedule under **Routines**. [Grok Bot routines](https://docs.grok.com/grok-bot/skills-routines-and-automations)

## Production Stack

| Layer | Tech |
|-------|------|
| Hosting | **Cloudflare Workers** (OpenNext adapter) |
| Database | **Neon PostgreSQL** (auth + saved states) via Prisma Neon serverless adapter |
| Auth | **Auth.js (NextAuth v5)** – magic link (Resend) |
| ORM | **Prisma** |
| Validation | **Zod** |
| UI | **Tailwind + shadcn** with Motion, Animate UI / Magic UI / React Bits–style accents |

Copy-first motion components live under `src/components/animate-ui`, `magicui`, and `react-bits` (keeps the Worker bundle small vs bulk UI kits).

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `AUTH_SECRET` | Yes (prod) | `openssl rand -base64 32` |
| `AUTH_URL` | Yes (prod) | `https://monzo-1p-challenge-calculator.online` |
| `DATABASE_URL` | Yes (prod) | Neon pooled connection string |
| `DIRECT_URL` | Yes (prod) | Neon direct connection string |
| `AUTH_RESEND_KEY` | Yes (prod) | Resend API key (magic links + monthly emails) |
| `AUTH_RESEND_FROM` | No | Default: `1p Challenge <noreply@monzo-1p-challenge-calculator.online>` |
| `CRON_SECRET` | Yes (prod) | Bearer token for `/api/cron/monthly-transfer` |

### Monthly transfer emails

Monthly emails are **opt-in**. Turn them on in the calculator’s **Email** tab and choose **Save reminder**. The Cloudflare Worker runs the job on the first of each month at **08:00 UTC** and retries outstanding deliveries at **09:00 UTC**. The deploy workflow applies the additive SQL in `prisma/monthly-reminder.sql` before publishing the Worker.

Ensure repo secrets include `AUTH_URL` and `CRON_SECRET`. To run the job manually against a local instance:

```bash
# Production deploy always syncs Cloudflare secrets from .dev.vars.production, then builds and deploys
npm run deploy

# Manually fire the monthly email job (uses CRON_SECRET + AUTH_URL)
npm run cron:trigger
```

## How the Math Works

- **Day 1** = 1p (or $M$ pence at $M\times$ scale), **Day k** = $k \times M$ pence  
- **Sum days a to b:** $[(b(b+1) − (a−1)a) / 2] \times M$ pence  
- **Mid-challenge rate swapping:** Supports changing multipliers on any day or date (e.g. 1p/day up to day 89, then 4p/day from day 90 onwards) with exact piecewise arithmetic series.  
- **Integer pence only**—no floats

### Scaling Multipliers (Monzo Extra / Perks / Max)

| Multiplier | Daily Increment | Day 1 | Day 365 | 365 Days | 364 Days |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1x (Standard)** | +1p / day | 1p | £3.65 | **£667.95** | **£664.30** |
| **2x (Double)** | +2p / day | 2p | £7.30 | **£1,335.90** | **£1,328.60** |
| **3x (Triple)** | +3p / day | 3p | £10.95 | **£2,003.85** | **£1,992.90** |
| **4x (Monzo Max)** | +4p / day | 4p | £14.60 | **£2,671.80** | **£2,657.20** |

## Deployment (Cloudflare)

**Notes:**
- **Free tier:** Workers are limited to 3 MiB. A `scripts/replace-og-for-cf.mjs` step swaps `@vercel/og` for a stub (~2.1 MB saved) to stay under the limit.
- **Windows:** Deploying locally can fail with `resvg.wasm?module` path errors. Use GitHub Actions (recommended) or WSL.

### Option A: GitHub Actions (recommended)

1. Push your repo to GitHub.
2. Add these **repository secrets** (Settings → Secrets and variables → Actions):
   - `CLOUDFLARE_API_TOKEN` – from [Cloudflare dashboard](https://dash.cloudflare.com/profile/api-tokens) (Create Token → Edit Cloudflare Workers)
   - `CLOUDFLARE_ACCOUNT_ID` – from Workers & Pages → Overview → Account ID
   - `AUTH_SECRET`, `AUTH_URL`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_RESEND_KEY`, `AUTH_RESEND_FROM`, `CRON_SECRET`
3. Push to `main` – the workflow deploys automatically.

### Option B: Deploy from terminal with production vars (WSL or Mac/Linux)

1. Copy the production template and fill in your values:
   ```bash
   cp .dev.vars.production.example .dev.vars.production
   # Edit .dev.vars.production with real production secrets
   ```
2. Run `npm run deploy` – builds and deploys, then **syncs Cloudflare secrets** from `.dev.vars.production`. Secrets are uploaded after deploy so `wrangler secret put` does not fail when a newer, undeployed Worker version already exists.
   - Use `npm run deploy -- --no-secrets` only if secrets are already set and you want to skip the upload step.

*(Windows can fail on deploy—use WSL or GitHub Actions.)*

**Note:** `npm run deploy`, `npm run deploy:prod`, and `npm run deploy:cf` all use the same script and sync secrets by default.

### Option C: Cloudflare Workers Build (connect Git)

**Important:** Use **Workers** (not Pages). Create → Workers & Pages → Workers → Create Worker → Connect to Git.

1. **Build command:** `npm run build:workers` (required). Plain `next build` / `npm run build` does not produce the OpenNext output (`.open-next/`) this Worker deploys. Equivalent explicit command: `npx opennextjs-cloudflare build && node scripts/replace-og-for-cf.mjs`
2. **Deploy command:** `npx wrangler deploy` (default)
3. **Framework preset:** None (or override if it defaults to Next.js)
4. **Build variables:** Add `AUTH_SECRET`, `AUTH_URL`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_RESEND_KEY`, `AUTH_RESEND_FROM`, `CRON_SECRET`
5. Push to trigger deploy. Cloudflare builds on Linux (avoids Windows issues).

**If you used Pages by mistake:** Cloudflare **Pages** expects `pages_build_output_dir` and uses the deprecated `@cloudflare/next-on-pages` adapter. This project uses **Workers** (OpenNext). Create a new **Worker** project: Workers & Pages → Workers → Create → Connect to Git. Use the build command above.

#### Troubleshooting: "Output directory .vercel/output/static not found"

This error means the repo is connected to **Cloudflare Pages**, not Workers. Pages looks for static output; this app outputs a Worker bundle (`.open-next/`).

**Fix:** Create a **Worker** project and connect the same repo:

1. Go to [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)
2. Click **Create** → **Worker** (not "Pages")
3. Choose **Connect to Git** → select your repo
4. Set **Build command:** `npm ci && npx opennextjs-cloudflare build && node scripts/replace-og-for-cf.mjs`
5. Set **Deploy command:** `npx wrangler deploy` (or leave default)
6. Add build variables (secrets) for `AUTH_SECRET`, `AUTH_URL`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_RESEND_KEY`, `AUTH_RESEND_FROM`, `CRON_SECRET`
7. Save. You can delete or ignore the old Pages project.

#### Troubleshooting: "Could not find compiled Open Next config"

This means the build command is wrong. Cloudflare Workers Build must use **OpenNext**, not plain Next.js. Set the build command to:

```
npm run build:workers
```

Do **not** use `npm run build` (that runs `next build` and produces the wrong output).

#### Troubleshooting: "Application error" when sending magic link

The Worker needs runtime secrets (AUTH_SECRET, AUTH_URL, DATABASE_URL, DIRECT_URL, AUTH_RESEND_KEY, AUTH_RESEND_FROM, CRON_SECRET). If they are missing, auth or monthly emails will fail.

- **GitHub Actions:** The workflow uploads secrets **after** deploy. Ensure all 7 vars are set in repo Settings → Secrets and variables → Actions. `AUTH_URL` must be `https://monzo-1p-challenge-calculator.online`.
- **Cloudflare Workers Build (connect Git):** Add secrets in the dashboard: Workers & Pages → your Worker → Settings → Variables and Secrets → Add variable (encrypted).
- **Manual deploy:** Run `npm run deploy` (loads `.dev.vars.production` and uploads secrets) or set them once: `npx wrangler secret put AUTH_SECRET`, etc.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Next.js build |
| `npm run build:cf` | Cloudflare build |
| `npm run build:workers` | Cloudflare build + OG stub (for Workers Build) |
| `npm run deploy` | Build + deploy, then sync Cloudflare secrets from `.dev.vars.production` |
| `npm run deploy:cf` | Same as `deploy` (secrets synced after deploy) |
| `npm run deploy:prod` | Alias of `npm run deploy` |
| `npm run cron:trigger` | Manually run the monthly transfer email job |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to DB |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run test:e2e` | Playwright E2E |

## Project Structure

```
.cursor/rules/     # AI rules (design, DB, schema, security, etc.)
.github/           # CI/CD, issue templates, PR template
app/               # Next.js app router
prisma/            # Schema and migrations
src/               # Components, lib
```

## Security

- Zod validation on all input
- Rate limiting on `/api/save` and `/api/saved`
- Security headers (CSP, X-Frame-Options, etc.)
- No secrets in client; env vars only
- Prisma for parameterized queries
- Auth.js for secure session

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community standards.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history.

## License

[MIT](LICENSE)

---
