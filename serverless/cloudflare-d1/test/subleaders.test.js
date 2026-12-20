import test from "node:test";
import assert from "node:assert/strict";
import { createSubleadersRepository } from "../src/repositories/subleaders.js";

function fakeDb({ user = null, record = null, admin = null, stats = [] } = {}) {
  const calls = [];
  let firstCall = 0;
  return {
    calls,
    async first(sql, params = []) {
      calls.push({ type: "first", sql, params });
      firstCall++;
      if (sql.includes("FROM users WHERE user_id")) return user;
      if (sql.includes("FROM sub_leaders")) return record;
      if (sql.includes("FROM channel_admins")) return admin;
      return null;
    },
    async all(sql, params = []) {
      calls.push({ type: "all", sql, params });
      if (sql.includes("GROUP BY status")) return stats;
      return [];
    },
    async run(sql, params = []) {
      calls.push({ type: "run", sql, params });
      return { success: true };
    },
  };
}

const config = {
  ownerIds: [101],
  defaultChannels: { alpha: { title: "Alpha" }, beta: { title: "Beta" } },
};

test("subleader assignment rejects owners, unknown channels and blocked users", async () => {
  const ownerDb = fakeDb();
  await assert.rejects(
    createSubleadersRepository(ownerDb, config).upsert(101, "alpha"),
    /owner/
  );

  const channelDb = fakeDb();
  await assert.rejects(
    createSubleadersRepository(channelDb, config).upsert(202, "missing"),
    /channel/
  );

  const blockedDb = fakeDb({ user: { blocked: 1 } });
  await assert.rejects(
    createSubleadersRepository(blockedDb, config).upsert(202, "alpha"),
    /blocked/
  );
});

test("subleader assignment uses parameterized upsert and updates user role", async () => {
  const db = fakeDb({ user: { blocked: 0 }, record: { created_by: 7 } });
  const repo = createSubleadersRepository(db, config);
  const result = await repo.upsert(202, "beta", null);

  assert.deepEqual(result, {
    userId: 202,
    channelKey: "beta",
    status: "active",
    createdBy: 7,
  });
  const writes = db.calls.filter((call) => call.type === "run");
  assert.equal(writes.length, 2);
  assert.match(writes[0].sql, /ON CONFLICT\(user_id\) DO UPDATE/);
  assert.deepEqual(writes[0].params, [202, "beta", null]);
  assert.match(writes[1].sql, /role = 'subleader'/);
  assert.deepEqual(writes[1].params, [202]);
});

test("channel authorization distinguishes inactive and mismatched scope", async () => {
  const inactive = createSubleadersRepository(fakeDb(), config);
  assert.deepEqual(await inactive.assertChannel(202, "alpha"), {
    ok: false,
    reason: "inactive",
  });

  const active = createSubleadersRepository(
    fakeDb({ record: { user_id: 202, channel_key: "alpha", status: "active" } }),
    config
  );
  assert.deepEqual(await active.assertChannel(202, "beta"), {
    ok: false,
    reason: "channel_mismatch",
    channelKey: "alpha",
  });
  assert.deepEqual(await active.assertChannel(202, "alpha"), {
    ok: true,
    channelKey: "alpha",
  });
});

test("channel statistics aggregate pending, publishing, approved and rejected", async () => {
  const db = fakeDb({
    stats: [
      { status: "pending", count: 3 },
      { status: "publishing", count: 2 },
      { status: "approved", count: 8 },
      { status: "rejected", count: 1 },
    ],
  });
  const stats = await createSubleadersRepository(db, config).channelStats("alpha");
  assert.deepEqual(stats, { total: 14, pending: 5, approved: 8, rejected: 1 });
});
