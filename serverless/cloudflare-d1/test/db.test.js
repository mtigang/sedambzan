import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/db.js";

function fakeD1() {
  const calls = [];
  const DB = {
    prepare(sql) {
      const call = { sql, params: [] };
      calls.push(call);
      return {
        bind(...params) {
          call.params = params;
          return {
            async all() { return { results: [{ value: 1 }, { value: 2 }] }; },
            async run() { return { success: true, meta: { changes: 1 } }; },
          };
        },
      };
    },
    async batch(statements) {
      calls.push({ type: "batch", count: statements.length });
      return statements.map(() => ({ success: true }));
    },
    async exec(sql) {
      calls.push({ type: "exec", sql });
      return { count: 1 };
    },
  };
  return { DB, calls };
}

test("database requires a D1 binding", () => {
  assert.throws(() => createDatabase({}), /Missing Cloudflare D1 binding/);
});

test("all and first return normalized row results", async () => {
  const { DB, calls } = fakeD1();
  const db = createDatabase({ DB });
  assert.deepEqual(await db.all("SELECT value FROM sample WHERE id = ?", [9]), [
    { value: 1 },
    { value: 2 },
  ]);
  assert.deepEqual(await db.first("SELECT value FROM sample WHERE id = ?", [9]), {
    value: 1,
  });
  assert.deepEqual(calls.map(({ params }) => params), [[9], [9]]);
});

test("run, batch and exec delegate to D1", async () => {
  const { DB, calls } = fakeD1();
  const db = createDatabase({ DB });
  assert.equal((await db.run("UPDATE sample SET value = ?", [3])).success, true);
  assert.equal((await db.batch([{ sql: "DELETE FROM sample WHERE id = ?", params: [1] }])).length, 1);
  assert.equal((await db.exec("CREATE TABLE sample (id INTEGER)")).count, 1);
  assert.deepEqual(calls.filter((call) => call.type === "batch"), [
    { type: "batch", count: 1 },
  ]);
});

test("SQL helpers reject empty SQL and non-array parameters", async () => {
  const { DB } = fakeD1();
  const db = createDatabase({ DB });
  await assert.rejects(db.all("  "), /non-empty string/);
  await assert.rejects(db.run("SELECT 1", "not-an-array"), /must be an array/);
  await assert.rejects(db.batch([{ sql: "", params: [] }]), /non-empty string/);
});
