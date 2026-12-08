# Aral Cloudflare D1 bridge (migration foundation)

This directory is the Cloudflare-side component for keeping the Telegram bot on
Telegram Serverless while moving persistent SQL storage to Cloudflare D1.

## Current status

This is **phase 1 only**:
- D1 schema migration mirrors the tables in `serverless/schema.js`.
- Worker exposes an authenticated, parameterized SQL endpoint.
- A first Telegram Serverless transport module now exists at `tgcloud/lib/d1_client.js`. It uses the documented `sdk` outbound `fetch` and reads its endpoint/key from a protected setting in the existing tgcloud database.
- The transport is deliberately not imported by the live `dbutil.js` yet. The Drizzle-style query-builder compatibility layer and full call-site migration are still outstanding.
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
6. Before enabling the bot transport, a trusted owner-only setup flow must
   store `{ "endpoint": "https://<worker-host>", "apiKey": "<key>" }` as the
   JSON value of the `cloudflare_d1_config` setting in the existing tgcloud DB.
   This is a transitional credential store, not a dedicated secrets manager:
   restrict who can change settings and rotate the key if source or database
   access is compromised. Never hard-code the API key in source.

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
