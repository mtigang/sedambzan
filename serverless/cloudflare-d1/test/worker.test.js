import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

function envWithDb() {
  const calls = [];
  const DB = {
    prepare(sql) {
      calls.push({ sql });
      return {
        bind(...params) {
          calls[calls.length - 1].params = params;
          return {
            async first() { return { ok: 1 }; },
            async first() { return { ok: 1 }; },
            async all() { return { results: [{ value: 7 }], success: true }; },
            async run() { return { success: true, meta: { changes: 1 } }; },
          };
        },
      };
    },
  };
  return { env: { DB, ARAL_API_KEY: 'test-secret' }, calls };
}

test('health endpoint checks D1 binding', async () => {
  const { env } = envWithDb();
  const response = await worker.fetch(new Request('https://worker.test/health'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'aral-d1-bridge' });
});

test('query endpoint rejects missing or invalid authorization', async () => {
  const { env } = envWithDb();
  const response = await worker.fetch(new Request('https://worker.test/v1/query', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sql: 'SELECT 1' }),
  }), env);
  assert.equal(response.status, 401);
});

test('query endpoint binds parameters and returns rows', async () => {
  const { env, calls } = envWithDb();
  const response = await worker.fetch(new Request('https://worker.test/v1/query', {
    method: 'POST',
    headers: {
      authorization: 'Bearer test-secret',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sql: 'SELECT value FROM sample WHERE id = ?',
      params: [42],
      mode: 'all',
    }),
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(calls[0], {
    sql: 'SELECT value FROM sample WHERE id = ?',
    params: [42],
  });
  const payload = await response.json();
  assert.deepEqual(payload.result.results, [{ value: 7 }]);
});

test('query endpoint rejects multi-statement SQL', async () => {
  const { env, calls } = envWithDb();
  const response = await worker.fetch(new Request('https://worker.test/v1/query', {
    method: 'POST',
    headers: {
      authorization: 'Bearer test-secret',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ sql: 'SELECT 1; DELETE FROM users', mode: 'all' }),
  }), env);
  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});
