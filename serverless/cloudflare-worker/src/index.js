/**
 * Cloudflare Workers entry — full Aral bot runtime
 * Does NOT switch production webhook until BOT_TOKEN is set and tests pass.
 */
import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema.js';
import { createTelegramApi } from './runtime/telegram.js';
import { runWithContext } from './runtime/context.js';

// Handlers (bundled with sdk alias)
import { default as handleMessage } from './handlers/message.js';
import { default as handleCallbackQuery } from './handlers/callback_query.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let out = 0;
  for (let i = 0; i < ba.length; i++) out |= ba[i] ^ bb[i];
  return out === 0;
}

export default {
  async fetch(request, env, cfCtx) {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/health') {
      try {
        const row = await env.DB.prepare('SELECT 1 AS ok').first();
        return json({
          ok: row && row.ok === 1,
          service: 'aral-bot',
          d1: 'aral-prod',
          hasBotToken: !!env.BOT_TOKEN,
          mode: env.BOT_MODE || 'cloudflare',
        });
      } catch (e) {
        return json({ ok: false, error: 'database_unavailable' }, 503);
      }
    }

    if (request.method === 'POST' && (url.pathname === '/telegram' || url.pathname === '/webhook')) {
      // Optional secret token header from Telegram setWebhook secret_token
      if (env.WEBHOOK_SECRET) {
        const got = request.headers.get('x-telegram-bot-api-secret-token') || '';
        if (!timingSafeEqual(got, env.WEBHOOK_SECRET)) {
          return json({ error: 'unauthorized' }, 401);
        }
      }

      if (!env.BOT_TOKEN) {
        return json({ ok: false, error: 'BOT_TOKEN_not_configured' }, 503);
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return json({ error: 'invalid_json' }, 400);
      }

      const db = drizzle(env.DB, { schema });
      const api = createTelegramApi(env.BOT_TOKEN);
      const ctx = { api, db, env };

      try {
        await runWithContext(ctx, async () => {
          if (update.callback_query) {
            await handleCallbackQuery(update.callback_query);
          } else if (update.message) {
            await handleMessage(update.message);
          } else if (update.edited_message) {
            await handleMessage(update.edited_message);
          }
          // other update types ignored for now but do not error
        });
      } catch (e) {
        console.error('update_handler', String((e && e.message) || e).slice(0, 500));
        // 200 so Telegram does not retry endlessly on logic bugs
      }
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  },
};
