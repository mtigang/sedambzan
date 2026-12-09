/**
 * Aral / Sedambzan — Cloudflare Workers + D1 runtime
 * Secrets: BOT_TOKEN, ARAL_API_KEY, OWNER_IDS (comma-separated)
 */

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function tg(env, method, body) {
  const token = env.BOT_TOKEN;
  if (!token) throw new Error('BOT_TOKEN_missing');
  const res = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json();
  if (!data.ok) {
    const err = new Error(data.description || 'telegram_error');
    err.code = data.error_code;
    throw err;
  }
  return data.result;
}

async function dbAll(env, sql, params) {
  params = params || [];
  const r = await env.DB.prepare(sql).bind.apply(env.DB.prepare(sql), params).all();
  return r.results || [];
}
async function dbFirst(env, sql, params) {
  params = params || [];
  return await env.DB.prepare(sql).bind.apply(env.DB.prepare(sql), params).first();
}
async function dbRun(env, sql, params) {
  params = params || [];
  return await env.DB.prepare(sql).bind.apply(env.DB.prepare(sql), params).run();
}

function bindStmt(env, sql, params) {
  const s = env.DB.prepare(sql);
  return params && params.length ? s.bind.apply(s, params) : s;
}
async function qAll(env, sql, params) {
  const r = await bindStmt(env, sql, params || []).all();
  return r.results || [];
}
async function qFirst(env, sql, params) {
  return bindStmt(env, sql, params || []).first();
}
async function qRun(env, sql, params) {
  return bindStmt(env, sql, params || []).run();
}

async function upsertUser(env, from) {
  if (!from || !from.id) return;
  const existing = await qFirst(env, 'SELECT user_id FROM users WHERE user_id = ?', [from.id]);
  if (existing) {
    await qRun(env, 'UPDATE users SET username = ?, first_name = ?, last_name = ?, last_seen = unixepoch() WHERE user_id = ?', [from.username || null, from.first_name || null, from.last_name || null, from.id]);
  } else {
    await qRun(env, "INSERT INTO users (user_id, username, first_name, last_name, role, blocked, started) VALUES (?, ?, ?, ?, 'user', 0, 1)", [from.id, from.username || null, from.first_name || null, from.last_name || null]);
  }
}

function isOwner(env, userId) {
  const raw = String(env.OWNER_IDS || '');
  const ids = raw.split(/[,\s]+/).map(Number).filter(Boolean);
  return ids.includes(Number(userId));
}

async function handleStart(env, msg) {
  const chatId = msg.chat.id;
  await upsertUser(env, msg.from);
  const owner = isOwner(env, msg.from && msg.from.id);
  const text = owner
    ? 'سلام مالک. ربات روی Cloudflare Workers + D1 فعال است.\nدیتابیس: aral-prod'
    : 'سلام! به ربات آرال خوش آمدید.\nبرای ارسال پیام از منو استفاده کنید.';
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text: text,
    reply_markup: {
      keyboard: owner
        ? [[{ text: '📥 پیام‌های در انتظار' }, { text: '📊 آمار' }], [{ text: '⚙️ ابزار' }]]
        : [[{ text: '✉️ ارسال پیام' }]],
      resize_keyboard: true,
    },
  });
}

async function handlePendingCount(env, msg) {
  const chatId = msg.chat.id;
  if (!isOwner(env, msg.from && msg.from.id)) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: 'فقط مالک.' });
    return;
  }
  const rows = await qAll(env, "SELECT channel_key, COUNT(*) AS c FROM messages WHERE status = 'pending' GROUP BY channel_key ORDER BY c DESC LIMIT 20");
  let text = '📊 پیام‌های در انتظار (D1):\n';
  if (!rows.length) text += 'هیچ پیام pending نیست.';
  else {
    var total = 0;
    for (var i = 0; i < rows.length; i++) {
      total += Number(rows[i].c) || 0;
      text += '• ' + rows[i].channel_key + ': ' + rows[i].c + '\n';
    }
    text += '\nجمع: ' + total;
  }
  await tg(env, 'sendMessage', { chat_id: chatId, text: text });
}

async function handleUserMessage(env, msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();
  if (!text || text.startsWith('/')) return;
  if (text === '📥 پیام‌های در انتظار' || text === '📊 آمار') {
    await handlePendingCount(env, msg);
    return;
  }
  if (text === '✉️ ارسال پیام') {
    await tg(env, 'sendMessage', { chat_id: chatId, text: 'پیام خود را بنویسید تا در صف pending ثبت شود.' });
    await qRun(env, 'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['state:' + msg.from.id, JSON.stringify({ kind: 'user_send', channelKey: 'sadambazan' })]);
    return;
  }
  const st = await qFirst(env, 'SELECT value FROM settings WHERE key = ?', ['state:' + msg.from.id]);
  var state = null;
  try { state = st && st.value ? JSON.parse(st.value) : null; } catch (_e) {}
  if (state && state.kind === 'user_send' && text.length >= 2) {
    await qRun(env, "INSERT INTO messages (user_id, content, channel_key, status) VALUES (?, ?, ?, 'pending')", [msg.from.id, text.slice(0, 4000), state.channelKey || 'sadambazan']);
    await qRun(env, 'DELETE FROM settings WHERE key = ?', ['state:' + msg.from.id]);
    await tg(env, 'sendMessage', { chat_id: chatId, text: '✅ پیام ثبت شد و در صف انتظار است.' });
  }
}

async function handleUpdate(env, update) {
  if (!update || !update.message) return;
  const msg = update.message;
  if (msg.from) await upsertUser(env, msg.from);
  const text = (msg.text || '').trim();
  if (text === '/start' || text.indexOf('/start ') === 0) {
    await handleStart(env, msg);
    return;
  }
  await handleUserMessage(env, msg);
}

function isAllowedSql(sql) {
  if (typeof sql !== 'string' || !sql.trim() || sql.length > 16384) return false;
  const n = sql.trim();
  if (/[;\u0000]/.test(n) || /--|\/\*/.test(n)) return false;
  return /^(SELECT|INSERT|UPDATE|DELETE|REPLACE)\b/i.test(n);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      try {
        const row = await env.DB.prepare('SELECT 1 AS ok').first();
        return json({ ok: !!(row && row.ok === 1), service: 'aral-bot', d1: 'aral-prod', hasBotToken: !!env.BOT_TOKEN });
      } catch (_e) {
        return json({ ok: false, error: 'database_unavailable' }, 503);
      }
    }
    if (request.method === 'POST' && (url.pathname === '/telegram' || url.pathname === '/webhook')) {
      try {
        const update = await request.json();
        await handleUpdate(env, update);
        return json({ ok: true });
      } catch (e) {
        console.error('webhook', String((e && e.message) || e).slice(0, 300));
        return json({ ok: false, error: 'handler_error' }, 200);
      }
    }
    if (url.pathname === '/v1/query' && request.method === 'POST') {
      const auth = request.headers.get('authorization') || '';
      if (!env.ARAL_API_KEY || auth !== 'Bearer ' + env.ARAL_API_KEY) return json({ error: 'unauthorized' }, 401);
      let body;
      try { body = await request.json(); } catch (_e) { return json({ error: 'invalid_json' }, 400); }
      const sql = body && body.sql;
      const params = (body && body.params) || [];
      const mode = (body && body.mode) || 'all';
      if (!isAllowedSql(sql)) return json({ error: 'sql_not_allowed' }, 400);
      if (!Array.isArray(params) || params.length > 100) return json({ error: 'invalid_params' }, 400);
      try {
        const statement = bindStmt(env, sql, params);
        let result;
        if (mode === 'first') result = await statement.first();
        else if (mode === 'run') result = await statement.run();
        else result = await statement.all();
        return json({ ok: true, result: result });
      } catch (e) {
        console.error('query', String((e && e.message) || e).slice(0, 200));
        return json({ ok: false, error: 'database_query_failed' }, 500);
      }
    }
    return json({ error: 'not_found' }, 404);
  },
};
