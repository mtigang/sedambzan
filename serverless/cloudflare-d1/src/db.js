/**
 * Native Cloudflare D1 access layer for the Aral Worker runtime.
 *
 * This deliberately exposes prepared-statement primitives rather than trying
 * to emulate Telegram Serverless' undocumented Drizzle query-builder internals.
 * Ported feature modules should use these helpers and explicit SQL.
 */

function assertSql(sql) {
  if (typeof sql !== "string" || !sql.trim()) {
    throw new TypeError("SQL must be a non-empty string");
  }
  return sql;
}

function statement(db, sql, params = []) {
  assertSql(sql);
  if (!Array.isArray(params)) throw new TypeError("SQL params must be an array");
  return db.prepare(sql).bind(...params);
}

export function createDatabase(env) {
  if (!env?.DB) throw new Error("Missing Cloudflare D1 binding: DB");

  return Object.freeze({
    async all(sql, params = []) {
      const result = await statement(env.DB, sql, params).all();
      return result.results ?? [];
    },

    async first(sql, params = []) {
      const rows = await statement(env.DB, sql, params).all();
      return rows.results?.[0] ?? null;
    },

    async run(sql, params = []) {
      return statement(env.DB, sql, params).run();
    },

    async batch(items) {
      if (!Array.isArray(items) || items.length === 0) return [];
      const prepared = items.map((item) =>
        statement(env.DB, item.sql, item.params ?? [])
      );
      return env.DB.batch(prepared);
    },

    async exec(sql) {
      assertSql(sql);
      return env.DB.exec(sql);
    },
  });
}
