const MAX_BODY_BYTES = 64 * 1024;
const MAX_SQL_LENGTH = 16 * 1024;
const MAX_PARAMS = 100;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function isAllowedSql(sql) {
  if (typeof sql !== "string" || !sql.trim() || sql.length > MAX_SQL_LENGTH) return false;
  const normalized = sql.trim();
  // One prepared statement per request. DDL, PRAGMA, transaction control and
  // multi-statement payloads are deliberately unavailable to the bot runtime.
  if (/[;\u0000]/.test(normalized)) return false;
  if (/--|\/\*/.test(normalized)) return false;
  return /^(SELECT|INSERT|UPDATE|DELETE|REPLACE)\b/i.test(normalized);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      try {
        const row = await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: row?.ok === 1, service: "aral-d1-bridge" });
      } catch (error) {
        console.error("D1 health check failed", error);
        return json({ ok: false, error: "database_unavailable" }, 503);
      }
    }

    if (url.pathname !== "/v1/query" || request.method !== "POST") {
      return json({ error: "not_found" }, 404);
    }

    const supplied = request.headers.get("authorization") || "";
    if (!env.ARAL_API_KEY || supplied !== `Bearer ${env.ARAL_API_KEY}`) {
      return json({ error: "unauthorized" }, 401);
    }

    const length = Number(request.headers.get("content-length") || 0);
    if (length > MAX_BODY_BYTES) return json({ error: "request_too_large" }, 413);

    let body;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
        return json({ error: "request_too_large" }, 413);
      }
      body = JSON.parse(raw);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const { sql, params = [], mode = "all" } = body || {};
    if (!isAllowedSql(sql)) return json({ error: "sql_not_allowed" }, 400);
    if (!Array.isArray(params) || params.length > MAX_PARAMS) {
      return json({ error: "invalid_params" }, 400);
    }
    if (!["all", "first", "run"].includes(mode)) {
      return json({ error: "invalid_mode" }, 400);
    }

    try {
      const statement = env.DB.prepare(sql).bind(...params);
      let result;
      if (mode === "first") {
        result = await statement.first();
      } else if (mode === "run") {
        result = await statement.run();
      } else {
        result = await statement.all();
      }
      return json({ ok: true, result });
    } catch (error) {
      console.error("D1 query failed", {
        message: String(error?.message || error).slice(0, 500),
      });
      return json({ ok: false, error: "database_query_failed" }, 500);
    }
  },
};
