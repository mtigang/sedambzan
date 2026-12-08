# Cloudflare D1 Migration — Engineering Audit

Branch: `feature/aral-cloudflare-runtime`
Status: **NOT READY FOR PRODUCTION**

This audit is based on the source tree at the current branch head. It is not a claim that the migration is complete.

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

The six principal libraries alone contain 67 select, 14 insert, 18 update, and 15 delete builder calls, plus raw SQL fragments. Replacing only `dbutil.js` would leave substantial live database traffic on Telegram Serverless SQLite. The current SDK documents raw `db.run/all/get/values` methods and a fluent builder, but does not document a query-compilation hook that can transparently redirect existing builder objects to an external database. A correct migration therefore requires a project-owned SQL/parameter adapter or explicit rewriting of each call site; a simple import swap is not compatible.

### Schema

The current migration declares the same 14 table names as `schema.js`. A manual column-by-column review of the declarations found the migration columns, names, nullability and defaults aligned in the inspected schema. This is a source review only; it is not yet a live D1 schema introspection test.

### Authentication and secret handling

The transport `tgcloud/lib/d1_client.js` has been changed to require endpoint/key as explicit caller-supplied configuration; it no longer reads credentials from SQLite. This prevents accidental use of the bot database as a secret store. However, the current bot runtime has no documented general-purpose secret injection API for ordinary update handlers, so there is still no production-safe credential source. Do not wire in or enable the transport until that gap is resolved.

The current bot has no Mini App flow. Telegram Serverless documents Mini App endpoints as a place for calls to outside services with secrets, but endpoints are invoked through the Mini App and are not a general secret-injection API for bot handlers. The December 8, 2026 SDK documentation now exposes `fetch`, `kv`, and `cache`. `kv` is persistent and shared across modules; it is useful for configuration but is not an isolated secret vault. A value stored in bot-readable SQLite or shared KV must not be described as confidential from all bot modules. A supported, owner-authenticated secret-injection mechanism must be established before switching the bot to D1. No credential should be committed to this repository or pasted into chat.

### Tests and data transfer

- Worker tests exist but have not yet been executed.
- Tests currently mock the D1 binding; they are not Cloudflare integration tests.
- A non-production D1 database named `aral-staging` has been provisioned in the connected Cloudflare account (EU jurisdiction). The 14 application tables from `0001_init.sql` were applied and verified through `sqlite_master`. The database currently reports 16 total tables: 14 application tables plus `_cf_KV` and `runtime_updates`; the latter two are not part of the canonical 14-table schema and require provenance review.
- No production data has been exported or imported.
- No row-count/checksum reconciliation has been performed.
- The first feature module (`users.js`) has been ported into a new Cloudflare-native repository at `src/repositories/users.js`; it is not wired into the production bot. Other bot modules remain on Telegram Serverless.
- The D1 transport now fails closed unless a trusted caller supplies credentials; no such production caller exists yet.

## Work started on `feature/aral-cloudflare-runtime`\n\n- Added `src/db.js`: native D1 prepared-statement helpers (`all`, `first`, `run`, `batch`, `exec`).\n- Added `src/telegram.js`: Telegram Bot API client reading `TELEGRAM_BOT_TOKEN` from a Worker secret binding.\n- Added `src/repositories/users.js`: first port of user upsert, role/admin checks, block list and blocked-user pagination. Owner IDs are injected into the repository factory rather than copied from the old static config.\n- Updated `wrangler.toml` to target the isolated `aral-staging` database and Worker name `aral-cloudflare-bot`. This is a staging config; no deployment was performed.\n- Verified the D1 schema table list and ran `EXPLAIN` checks for the five SQL patterns used by the ported users repository. No user rows were inserted or modified during these checks.\n\n## Required completion gates

1. Inventory every database call and every SQL/raw-SQL path in deployed modules.
2. Implement a compatible D1 data layer, including result shapes, timestamps, transactions/batches, and error semantics.
3. Establish secure credential delivery that does not put the Worker key in source, GitHub, bot-readable SQLite, or bot-readable KV.
4. Add tests for each data-layer operation and regression tests for all bot workflows.
5. Run isolated integration tests against a non-production D1 database.
6. Export production data with the existing export path, import in bounded batches, and reconcile every table's row counts and key invariants.
7. Perform a controlled cutover with a verified rollback plan.
8. Only then make the PR ready for review/merge and deploy.

## Production safety

Do not run `tgcloud push`, apply a production D1 migration, delete or alter the existing Telegram Serverless database, or switch the live bot to D1 until all gates above pass and the owner explicitly approves the cutover.
