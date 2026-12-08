import test from "node:test";
import assert from "node:assert/strict";
import { api, InputFile, runWithRuntime } from "../src/runtime/sdk.js";

const fakeD1 = { prepare() { throw new Error("Unexpected D1 query in this test"); } };

test("Telegram API calls keep the correct token across overlapping requests", async () => {
  const originalFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    return new Response(JSON.stringify({ ok: true, result: { id: 1 } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const [first, second] = await Promise.all([
      runWithRuntime({ DB: fakeD1, BOT_TOKEN: "token-A" }, async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
        return api.getMe();
      }),
      runWithRuntime({ DB: fakeD1, BOT_TOKEN: "token-B" }, async () => api.getMe()),
    ]);

    assert.deepEqual(first, { id: 1 });
    assert.deepEqual(second, { id: 1 });
    assert.equal(seen.length, 2);
    assert.ok(seen.some((url) => url.includes("/bottoken-A/")));
    assert.ok(seen.some((url) => url.includes("/bottoken-B/")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("InputFile payloads use multipart form data", async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (_url, init) => {
    captured = init;
    return new Response(JSON.stringify({ ok: true, result: { message_id: 7 } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    await runWithRuntime({ DB: fakeD1, BOT_TOKEN: "test-token" }, () =>
      api.sendDocument({
        chat_id: 123,
        document: new InputFile(new Uint8Array([65, 66, 67]), "sample.txt", {
          type: "text/plain",
        }),
      }),
    );

    assert.ok(captured.body instanceof FormData);
    assert.equal(captured.body.get("chat_id"), "123");
    assert.ok(captured.body.get("document") instanceof Blob);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
