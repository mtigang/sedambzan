# Aral — Cloudflare Worker migration

This directory is the new Cloudflare-native implementation target for Aral.
The old Telegram Serverless runtime remains untouched while the Worker is built
and tested against the isolated `aral-staging` D1 database.

## Rollout rule

**Build and validate the bot first; restore real data later.**

- The staging database is schema-only. No production user, channel, message,
  admin, shift, or conversation data is copied into it.
- Keep the current Telegram Serverless bot and its database unchanged.
- Port every feature into Worker-native modules that use the direct D1 binding.
- Add a versioned backup/restore tool and validate it with synthetic test data.
- After Telegram's current service is available and the new runtime passes its
  feature tests, export the old bot's data, restore it to production D1, verify
  counts and invariants, then perform an explicitly approved cutover.

## Current implementation

- `migrations/0001_init.sql`: 14-table D1 schema matching the inspected
  Telegram Serverless schema.
- `src/db.js`: prepared-statement D1 helpers (`all`, `first`, `run`,
  `batch`, `exec`).
- `src/telegram.js`: Telegram Bot API client. Requires
  `TELEGRAM_BOT_TOKEN` as a Cloudflare Worker secret.
- `src/repositories/users.js`: initial users/admin/block-list repository port.
- `src/repositories/subleaders.js`: D1 subleader persistence, channel-scope
  authorization, channel-admin listing, and channel statistics.
- `src/index.js`: legacy authenticated D1 bridge prototype. It is not the
  final webhook runtime and must not be treated as the completed bot.
- `test/`: Node unit tests and mocks. These do not replace D1 integration or
  Telegram workflow tests.

## Development

Requires Node.js 20+.

```sh
cd serverless/cloudflare-d1
npm test
```

The test suite runs without production data or Cloudflare credentials. Tests
must not use a production D1 database.

## Cloudflare resources

The current Wrangler config targets the isolated staging database
`aral-staging`. Do not change it to production while implementing features.
Do not deploy, change Telegram webhooks, or configure live bot secrets as part
of ordinary unit-test work.

Worker secrets must be set through Cloudflare's secret-management interface,
never committed to GitHub or pasted into chat. The eventual webhook runtime
will validate Telegram's webhook secret header before processing updates.

## Migration requirements

1. Complete an inventory of all existing handlers, commands, callbacks,
   background drains, schedules, and database operations.
2. Port all persistence operations to native, parameterized D1 repositories.
3. Port the complete update dispatcher and all Telegram workflows.
4. Implement idempotent update processing and safe retry behavior.
5. Add regression tests for all existing bot features and isolated D1
   integration tests using synthetic records.
6. Implement a versioned export/restore format and test round-trip integrity
   on synthetic data.
7. Only after the Cloudflare bot is stable, restore the latest real backup into
   production D1, reconcile row counts and key invariants, and prepare rollback.
8. Cut over only with explicit owner approval.

Never run `tgcloud push`, modify the existing Telegram Serverless database,
deploy a production Worker, or switch the live webhook until the gates above
pass and cutover is explicitly approved.
