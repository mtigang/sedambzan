import messageHandler from "./handlers/message.js";
import callbackHandler from "./handlers/callback_query.js";
import { runWithRuntime } from "./runtime/sdk.js";

const WEBHOOK_PATH = "/telegram/webhook";
const UPDATE_LEASE_SECONDS = 90;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function constantTimeEqual(left, right) {
  const a = new TextEncoder().encode(String(left || ""));
  const b = new TextEncoder().encode(String(right || ""));
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

async function claimUpdate(db, updateId) {
  const leaseUntil = Math.floor(Date.now() / 1000) + UPDATE_LEASE_SECONDS;
  const claimed = await db.prepare(`
    INSERT INTO runtime_updates (update_id, status, lease_until, attempts, updated_at)
    VALUES (?, 'processing', ?, 1, unixepoch())
    ON CONFLICT(update_id) DO UPDATE SET
      status = 'processing',
      lease_until = excluded.lease_until,
      attempts = runtime_updates.attempts + 1,
      updated_at = unixepoch()
    WHERE runtime_updates.status != 'done'
      AND runtime_updates.lease_until < unixepoch()
    RETURNING update_id
  `).bind(updateId, leaseUntil).first();

  if (claimed) return "claimed";
  const existing = await db.prepare(
    "SELECT status FROM runtime_updates WHERE update_id = ?"
  ).bind(updateId).first();
  if (existing?.status === "done") return "done";
  return "busy";
}

async function finishUpdate(db, updateId, status) {
  await db.prepare(
    "UPDATE runtime_updates SET status = ?, lease_until = 0, updated_at = unixepoch() WHERE update_id = ?"
  ).bind(status, updateId).run();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: true, service: "aral-cloudflare-bot" });
      } catch (error) {
        console.error("health check failed", error);
        return json({ ok: false, error: "database_unavailable" }, 503);
      }
    }

    if (url.pathname !== WEBHOOK_PATH || request.method !== "POST") {
      return json({ error: "not_found" }, 404);
    }

    const webhookSecret = env.TELEGRAM_WEBHOOK_SECRET || env.WEBHOOK_SECRET;
    if (!webhookSecret || !constantTimeEqual(
      request.headers.get("X-Telegram-Bot-Api-Secret-Token"),
      webhookSecret,
    )) {
      return json({ error: "unauthorized" }, 401);
    }

    let update;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > 1024 * 1024) {
        return json({ error: "request_too_large" }, 413);
      }
      update = JSON.parse(raw);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const updateId = Number(update?.update_id);
    if (!Number.isSafeInteger(updateId) || updateId < 0) {
      return json({ error: "invalid_update_id" }, 400);
    }

    let claim;
    try {
      claim = await claimUpdate(env.DB, updateId);
    } catch (error) {
      console.error("update claim failed", error);
      return json({ error: "update_claim_failed" }, 503);
    }
    if (claim === "done") return json({ ok: true, duplicate: true });
    if (claim === "busy") {
      // Ask Telegram to retry after the active attempt finishes or its lease expires.
      return json({ error: "update_in_progress" }, 503);
    }

    try {
      await runWithRuntime(env, async () => {
        if (update?.callback_query) {
          await callbackHandler(update.callback_query);
        } else if (update?.message) {
          await messageHandler(update.message);
        } else if (update?.edited_message) {
          await messageHandler(update.edited_message);
        }
      });
      await finishUpdate(env.DB, updateId, "done");
      return json({ ok: true });
    } catch (error) {
      try {
        await finishUpdate(env.DB, updateId, "failed");
      } catch (markError) {
        console.error("failed to release update lease", markError);
      }
      console.error("update processing failed", {
        updateId,
        message: String(error?.stack || error).slice(0, 2000),
      });
      return json({ ok: false, error: "update_processing_failed" }, 500);
    }
  },
};
