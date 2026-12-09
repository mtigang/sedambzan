# Aral Bot — Cloudflare Workers + D1

## Live
- Worker: `https://aral-bot.omidrad1379620.workers.dev`
- Health: `/health`
- Telegram webhook: `POST /telegram`
- D1 database: `aral-prod` (id `1073db59-e674-4b16-83fa-f74c7046f4cc`)

## Done
- D1 schema (all core tables) applied
- Worker deployed with D1 binding
- Secrets: ARAL_API_KEY, OWNER_IDS
- Foundation handlers: /start, pending count, basic message submit

## Required from you
1. Bot API token (not tgcloud CLI token) as Worker secret `BOT_TOKEN`
2. Set Telegram webhook to:
   `https://aral-bot.omidrad1379620.workers.dev/telegram`
3. Approve full feature port + data migration from Telegram Serverless SQLite

## Free plan warning
High-traffic bots can exceed free Worker requests and D1 read/write quotas.
Monitor Cloudflare dashboard after cutover.

## Never commit
- CLOUDFLARE_API_TOKEN
- BOT_TOKEN
- ARAL_API_KEY
- `.env.local`
