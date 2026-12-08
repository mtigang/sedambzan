import messageHandler from "../../tgcloud/handlers/message.js";
import callbackHandler from "../../tgcloud/handlers/callback_query.js";
import { runWithRuntime } from "./runtime/sdk.js";

const WEBHOOK_PATH = "/telegram/webhook";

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      try {
        const row = await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: row?.ok === 1, service: "aral-cloudflare-bot" });
      } catch (error) {
        console.error("health check failed", error);
        return json({ ok: false, error: "database_unavailable" }, 503);
      }
    }

    if (url.pathname !== WEBHOOK_PATH || request.method !== "POST") {
      return json({ error: "not_found" }, 404);
    }

    if (!env.WEBHOOK_SECRET || !constantTimeEqual(
      request.headers.get("X-Telegram-Bot-Api-Secret-Token"),
      env.WEBHOOK_SECRET,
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
      return json({ ok: true });
    } catch (error) {
      console.error("update processing failed", {
        updateId: update?.update_id ?? null,
        message: String(error?.stack || error).slice(0, 2000),
      });
      // Non-2xx asks Telegram to retry the update. Handlers must therefore
      // keep externally visible writes idempotent where possible.
      return json({ ok: false, error: "update_processing_failed" }, 500);
    }
  },
};
