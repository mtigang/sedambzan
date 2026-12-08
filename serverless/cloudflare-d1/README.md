# Aral Cloudflare D1 bridge (migration foundation)

This directory is the Cloudflare-side component for keeping the Telegram bot on
Telegram Serverless while moving persistent SQL storage to Cloudflare D1.

## Current status

This is **phase 1 only**:
- D1 schema migration mirrors the tables in `serverless/schema.js`.
- Worker exposes an authenticated, parameterized SQL endpoint.
- No Telegram bot module is switched to this endpoint yet.
- The bot-side secret-injection mechanism is not yet established.
- Do not deploy the Telegram bot against D1 until the client adapter, secure
  credential delivery, migration verification, and integration tests are complete.

## Provisioning

1. Create a D1 database named `aral-prod`.
2. Replace `database_id` in `wrangler.toml` with the ID from Cloudflare.
3. Apply the migration with Wrangler:
   `npx wrangler d1 migrations apply aral-prod --remote`
4. Deploy the Worker from this directory:
   `npx wrangler deploy`
5. Add a Worker secret named `ARAL_API_KEY` using a newly generated random
   value. Never commit the secret or put it in this repository.
6. **Do not connect the bot yet.** The currently published Telegram Serverless
   SDK reference documents outbound HTTP and KV, but does not document a
   dedicated runtime secret/environment-variable facility for bot modules.
   KV is persistent application storage, not a secrets manager. A secure
   credential-injection method must be confirmed before the bot client is
   enabled; never hard-code the API key in a deployed module or commit it.

## API

- `GET /health`: checks the Worker and D1 binding.
- `POST /v1/query`: requires `Authorization: Bearer <ARAL_API_KEY>`.

Request JSON:
```json
{ "sql": "SELECT user_id FROM users WHERE user_id = ?", "params": [123], "mode": "all" }
```

Supported modes: `all`, `first`, `run`.

Only one SELECT/INSERT/UPDATE/DELETE/REPLACE statement is accepted per request.
Parameters must be bound; SQL comments, DDL, PRAGMA, transaction-control and
multi-statement requests are rejected. The API key must be high entropy and
rotated if exposed.

## Compatibility notes

- D1 is SQLite-based, but remote calls add network latency and do not inherit
  Telegram Serverless' local `db` API.
- Telegram Serverless uses its own Drizzle-like SDK. A compatibility adapter
  must be implemented and tested before replacing imports in bot modules.
- D1 timestamps remain integer Unix seconds to match the current schema.
- The migration intentionally omits foreign keys, matching the Telegram
  Serverless schema constraints.
