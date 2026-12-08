import { db, fetch } from 'sdk';
import { eq } from 'sdk/db';
import { settings } from '../schema.js';

const CONFIG_KEY = 'cloudflare_d1_config';
let cachedConfig = null;

/**
 * Transitional D1 transport for Telegram Serverless.
 *
 * The endpoint and API key are read from the existing Telegram Serverless
 * settings table, never embedded in source. The setting must be written only
 * by a trusted owner-side setup path after the Worker has been deployed.
 *
 * This module is intentionally not wired into dbutil.js yet. Callers must not
 * switch over until the full query-builder compatibility layer is complete.
 */
async function loadConfig() {
  if (cachedConfig) return cachedConfig;

  const rows = await db.select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, CONFIG_KEY))
    .limit(1)
    .all();

  const raw = rows && rows[0] && rows[0].value;
  if (!raw) throw new Error('Cloudflare D1 is not configured');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Cloudflare D1 configuration is invalid');
  }

  const endpoint = String(parsed.endpoint || '').trim().replace(/\/+$/, '');
  const apiKey = String(parsed.apiKey || '').trim();

  if (!/^https:\/\//i.test(endpoint) || !apiKey) {
    throw new Error('Cloudflare D1 configuration is incomplete');
  }

  cachedConfig = Object.freeze({ endpoint, apiKey });
  return cachedConfig;
}

/**
 * Execute one parameterized SQL statement through the authenticated Worker.
 * mode: all | first | run
 *
 * No automatic retries are performed: retrying a write after a network error
 * could duplicate a non-idempotent operation.
 */
export async function d1Query(sql, params = [], mode = 'all') {
  if (typeof sql !== 'string' || !sql.trim()) {
    throw new TypeError('SQL statement is required');
  }
  if (!Array.isArray(params)) throw new TypeError('SQL params must be an array');
  if (!['all', 'first', 'run'].includes(mode)) {
    throw new TypeError('Unsupported D1 query mode');
  }

  const config = await loadConfig();
  const response = await fetch(config.endpoint + '/v1/query', {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + config.apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ sql, params, mode }),
  });

  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('Cloudflare D1 returned an invalid response (HTTP ' + response.status + ')');
  }

  if (!response.ok || !payload || payload.ok !== true) {
    const reason = payload && payload.error ? payload.error : 'request_failed';
    throw new Error('Cloudflare D1 request failed: ' + reason);
  }

  if (mode === 'all') {
    const result = payload.result;
    return result && Array.isArray(result.results) ? result.results : [];
  }
  return payload.result == null ? null : payload.result;
}

export function clearD1ConfigCache() {
  cachedConfig = null;
}
