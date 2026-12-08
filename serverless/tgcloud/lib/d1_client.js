import { fetch } from 'sdk';

/**
 * D1 transport. Credentials must come from a trusted secret source supplied
 * by the caller; never read them from bot-readable SQLite or shared KV.
 *
 * Telegram Serverless currently documents no general-purpose secret
 * injection API for ordinary update handlers. Keep this transport unused
 * until such a source is available and verified.
 */
function normalizeConfig(config) {
  const endpoint = String(config?.endpoint || '').trim().replace(/\/+$/, '');
  const apiKey = String(config?.apiKey || '').trim();
  if (!/^https:\/\//i.test(endpoint) || !apiKey) {
    throw new Error('D1 credentials are unavailable from a trusted secret source');
  }
  return { endpoint, apiKey };
}

/** No automatic retries: a network error after a write may be ambiguous. */
export async function d1Query(sql, params = [], mode = 'all', config) {
  if (typeof sql !== 'string' || !sql.trim()) throw new TypeError('SQL statement is required');
  if (!Array.isArray(params)) throw new TypeError('SQL params must be an array');
  if (!['all', 'first', 'run'].includes(mode)) throw new TypeError('Unsupported D1 query mode');

  const trusted = normalizeConfig(config);
  const response = await fetch(trusted.endpoint + '/v1/query', {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + trusted.apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ sql, params, mode }),
  });

  const raw = await response.text();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error('Cloudflare D1 returned an invalid response (HTTP ' + response.status + ')');
  }
  if (!response.ok || !payload || payload.ok !== true) {
    throw new Error('Cloudflare D1 request failed: ' + String(payload?.error || 'request_failed'));
  }
  if (mode === 'all') {
    return Array.isArray(payload.result?.results) ? payload.result.results : [];
  }
  return payload.result == null ? null : payload.result;
}
