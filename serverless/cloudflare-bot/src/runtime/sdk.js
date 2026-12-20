import { AsyncLocalStorage } from "node:async_hooks";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../schema.js";

const requestContext = new AsyncLocalStorage();

export class InputFile {
  constructor(bytes, filename = "file.bin", options = {}) {
    this.bytes = bytes;
    this.filename = String(filename || "file.bin");
    this.type = String(options.type || "application/octet-stream");
  }
}

function context() {
  const value = requestContext.getStore();
  if (!value) throw new Error("No active Cloudflare request context");
  return value;
}

function hasInputFile(value, seen = new Set()) {
  if (value instanceof InputFile) return true;
  if (!value || typeof value !== "object" || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((item) => hasInputFile(item, seen));
}

function appendFormValue(form, key, value) {
  if (value === undefined || value === null) return;
  if (value instanceof InputFile) {
    const bytes = value.bytes instanceof Blob
      ? value.bytes
      : new Blob([value.bytes], { type: value.type });
    form.append(key, bytes, value.filename);
    return;
  }
  if (Array.isArray(value) || (typeof value === "object" && !(value instanceof Blob))) {
    form.append(key, JSON.stringify(value));
    return;
  }
  form.append(key, String(value));
}

async function telegramCall(method, args) {
  const { env } = context();
  const token = String(env.TELEGRAM_BOT_TOKEN || env.BOT_TOKEN || "");
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN Worker secret is not configured");

  let response;
  if (hasInputFile(args)) {
    const form = new FormData();
    for (const [key, value] of Object.entries(args || {})) appendFormValue(form, key, value);
    response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      body: form,
    });
  } else {
    response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args || {}),
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Telegram API returned invalid JSON for ${method} (HTTP ${response.status})`);
  }
  if (!response.ok || payload?.ok !== true) {
    const error = new Error(String(payload?.description || `Telegram API ${method} failed`));
    error.code = Number(payload?.error_code || response.status);
    error.method = method;
    throw error;
  }
  return payload.result;
}

export const api = new Proxy(Object.create(null), {
  get(_target, property) {
    if (property === "then" || typeof property !== "string") return undefined;
    return (args = {}) => telegramCall(property, args);
  },
});

export const db = new Proxy(Object.create(null), {
  get(_target, property) {
    const database = context().db;
    const value = Reflect.get(database, property, database);
    return typeof value === "function" ? value.bind(database) : value;
  },
});

export function runWithRuntime(env, callback) {
  if (!env?.DB || typeof env.DB.prepare !== "function") {
    throw new Error("D1 binding DB is missing");
  }
  const database = drizzle(env.DB, { schema });
  return requestContext.run({ env, db: database }, callback);
}
