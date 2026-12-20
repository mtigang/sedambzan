# Aral Cloudflare Worker runtime

This is the Cloudflare-native runtime track for Aral. It reuses the existing
Telegram handlers and business logic, replaces the Telegram Serverless SDK
with a request-scoped compatibility adapter, and connects the existing schema
to Cloudflare D1 through Drizzle ORM.

## What is implemented in this branch

- Telegram webhook entry point at `POST /telegram/webhook`.
- Telegram webhook secret validation using
  `X-Telegram-Bot-Api-Secret-Token`.
- Request-scoped Telegram Bot API and Drizzle D1 adapters. Request context is
  isolated with `AsyncLocalStorage`, avoiding a process-global mutable DB/API
  object when Worker requests overlap.
- Vendored copies of the current message/callback handlers and `lib/*`
  business logic under `src/handlers` and `src/lib`. Wrangler aliases map
  `sdk`, `sdk/db`, and `schema` to Cloudflare-compatible implementations.
- A `sync-source` command to refresh those copies from `../tgcloud`.
- D1 schema expressed with Drizzle SQLite tables and the complete 14-table
  initial SQL migration.
- Durable webhook update claim/lease table to reduce duplicate processing
  when Telegram retries webhook deliveries.
- `GET /health` for a minimal D1 connectivity check.

## Important: not a production cutover

This is an implementation branch, not a live migration.

- The Telegram Serverless deployment and its database remain unchanged.
- No D1 database has been provisioned or modified by this repository change.
- No production rows have been exported or imported.
- No webhook has been switched.
- No Worker has been deployed.
- The runtime still needs a full compatibility audit and test pass against the
  actual Telegram Serverless SDK behavior, including result shapes, file
  uploads, and all database query patterns.
- The 90-second webhook lease is a retry/deduplication guard, not a guarantee
  of exactly-once Telegram side effects. Some handlers perform external sends;
  those paths still need idempotency review.

Do not switch the Telegram webhook or disable the current bot until the
non-production test, data reconciliation, rollback rehearsal, and owner
approval gates are complete.

## Local validation

From this directory:

```sh
npm install
npm run sync-source
npx wrangler d1 migrations apply aral-prod --local
npm test
npm run check
```

The configured `database_id` is deliberately a placeholder. Create a
non-production D1 database first and use a separate Wrangler environment or
configuration for it. Do not point this branch at production data during the
first validation pass.

## Required Worker secrets

Set these through Wrangler's interactive secret prompt; never commit them or
paste them into chat:

```sh
npx wrangler secret put BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
```

- `BOT_TOKEN`: the Telegram bot token.
- `WEBHOOK_SECRET`: a newly generated high-entropy secret accepted by
  Telegram's webhook secret-token parameter.

## Webhook setup (only after a successful staging deployment)

Configure Telegram's webhook URL to:

```
https://<worker-hostname>/telegram/webhook
```

Pass the same `WEBHOOK_SECRET` as Telegram's `secret_token` and restrict
`allowed_updates` to the update types handled by this Worker:
`message`, `edited_message`, and `callback_query`.

Do not run this against the production bot until the staging deployment and
full regression checks have passed.

## Architecture

- `src/index.js`: webhook authentication, update lease, dispatch and health.
- `src/runtime/sdk.js`: compatibility surface for `sdk` imports. It binds
  Drizzle and Telegram API calls to the active request.
- `src/schema.js`: Drizzle SQLite schema corresponding to the original
  `../schema.js` and `migrations/0001_init.sql`.
- `migrations/`: D1 schema and webhook processing metadata.
- `src/handlers` and `src/lib`: vendored copies of current bot code. After
  changing Telegram Serverless source, run `npm run sync-source` and review
  the resulting diff before committing.

## Remaining completion gates

1. Run Wrangler dry-run bundling and fix every unresolved alias/import.
2. Run unit and integration tests with a real non-production D1 binding.
3. Audit all SQL builder methods, timestamps, result shapes, conflict handling,
   and `InputFile`/multipart behavior against the current bot code.
4. Test every major user/admin/owner workflow and background drain path.
5. Export the Telegram Serverless database, import into staging D1, and
   reconcile every table's row count and critical invariants.
6. Rehearse rollback to the existing Telegram Serverless deployment.
7. Obtain explicit approval before production data movement or webhook
   cutover.
