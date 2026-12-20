# Cloudflare D1 Migration — Engineering Audit

Branch: `feature/aral-cloudflare-runtime`
Status: **NOT READY FOR PRODUCTION**

This audit records implementation progress and remaining gates. It is not a claim that the migration is complete.

## Agreed rollout strategy

The first milestone is to make the Cloudflare-hosted bot work with a clean, empty D1 database. Restoring current production data is deliberately deferred until the new runtime is implemented and passes isolated testing.

- Keep the existing Telegram Serverless bot and its database untouched while building and testing the Cloudflare runtime.
- Do not export, import, or copy production user/channel/message data during the initial runtime build.
- Design the schema and future backup/restore tooling so a later export file can be validated and imported in bounded batches.
- Once Telegram's existing service is available and the Cloudflare bot is ready, create a fresh backup from the old bot, restore it into production D1, reconcile counts and invariants, then perform a controlled cutover.
- The staging D1 database is non-production and currently contains only the schema, not a restored production dataset.

## Findings

### Database surface

A first-pass scan counted at least 173 direct `db.*` references in the primary runtime modules:

| Module | Direct `db.*` references |
|---|---:|
| `lib/dbutil.js` | 76 |
| `lib/announcements.js` | 8 |
| `lib/anonymous.js` | 12 |
| `lib/owner_analytics.js` | 2 |
| `lib/subleader.js` | 6 |
| `lib/users.js` | 10 |
| `handlers/message.js` | 15 |
| `handlers/callback_query.js` | 34 |
| `lib/db_export.js` | 1 |
| `lib/announce_drain.js` | 4 |
| `lib/hole_drain.js` | 5 |
| **Total scanned** | **173** |

This is a count of source references, not a verified count of unique SQL statements or runtime operations. Additional files and indirect database paths still require a complete scan.

The six principal libraries alone contain 67 select, 14 insert, 18 update, and 15 delete builder calls, plus raw SQL fragments. Replacing only `dbutil.js` would leave substantial live database traffic on Telegram Serverless SQLite. A correct migration requires a project-owned SQL/parameter adapter or explicit rewriting of each call site; a simple import swap is not compatible.

### Schema

The current migration declares the same 14 table names as `schema.js`. A manual column-by-column review found the inspected columns, names, nullability and defaults aligned. This is a source review, not a complete runtime compatibility test.

### Authentication and secret handling

The Cloudflare Worker must receive Telegram credentials through Worker secrets, never source code, GitHub, bot-readable SQLite, or shared bot-readable KV. The Cloudflare runtime should use a direct D1 binding rather than the old Telegram Serverless bridge. No credentials should be committed to this repository or pasted into chat.

### Tests and data transfer

- Worker tests exist but have not yet been executed.
- Tests currently mock the D1 binding; they are not Cloudflare integration tests.
- A non-production D1 database named `aral-staging` has been provisioned in the connected Cloudflare account (EU jurisdiction). The 14 application tables from `0001_init.sql` were applied and verified. The database reports 16 total tables: 14 application tables plus `_cf_KV` and `runtime_updates`; the latter two are not part of the canonical schema and must not be deleted without provenance review.
- No production data has been exported or imported. This is intentional under the agreed rollout strategy.
- The first feature module (`users.js`) has been ported into `src/repositories/users.js`; it is not wired into the live bot. Other bot modules remain to be ported.
- Five SQL patterns used by the users repository passed D1 `EXPLAIN` checks. This does not constitute end-to-end repository testing.

## Work started on `feature/aral-cloudflare-runtime`

- Added `src/db.js`: native D1 prepared-statement helpers (`all`, `first`, `run`, `batch`, `exec`).
- Added `src/telegram.js`: Telegram Bot API client reading `TELEGRAM_BOT_TOKEN` from a Worker secret binding.
- Added `src/repositories/users.js`: first port of user upsert, role/admin checks, block list and blocked-user pagination.
- Updated `wrangler.toml` to target the isolated `aral-staging` database and Worker name `aral-cloudflare-bot`. No deployment was performed.
- Verified the D1 schema table list and ran SQL `EXPLAIN` checks. No production rows were copied or modified.

## Required completion gates

1. Inventory every database call and every SQL/raw-SQL path in deployed modules.
2. Implement the full Cloudflare-native data layer and port every bot feature.
3. Establish secure Worker secret configuration.
4. Add unit and regression tests for all bot workflows.
5. Run isolated integration tests against the empty staging D1 database.
6. Implement and test a versioned backup/restore format using synthetic staging data; do not require production data for this work.
7. Only after the Cloudflare runtime is stable and Telegram's existing service is available, export the live data, restore it into production D1 in bounded batches, and reconcile row counts and key invariants.
8. Perform a controlled cutover with a verified rollback plan and explicit owner approval.

## Production safety

Do not run `tgcloud push`, alter the existing Telegram Serverless database, deploy a production Worker, change the live webhook, or switch the live bot to D1 until the implementation and test gates pass and the owner explicitly approves the cutover.