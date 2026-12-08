import { db } from 'sdk';
import { users, settings } from 'schema';
import { eq, desc, sql } from 'sdk/db';
import { OWNER_IDS } from 'lib/config';

export function isOwner(userId) {
  return OWNER_IDS.map(Number).includes(Number(userId));
}

export async function upsertUser(from) {
  if (!from || !from.id) return;
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.userId, from.id))
    .all();
  if (existing && existing.length) {
    const keepRole = isOwner(from.id)
      ? 'owner'
      : existing[0].role === 'admin' || existing[0].role === 'subleader'
        ? existing[0].role
        : existing[0].role || 'user';
    await db
      .update(users)
      .set({
        username: from.username || null,
        firstName: from.first_name || null,
        lastName: from.last_name || null,
        lastSeen: new Date(),
        role: keepRole,
      })
      .where(eq(users.userId, from.id))
      .run();
    return;
  }
  await db
    .insert(users)
    .values({
      userId: from.id,
      username: from.username || null,
      firstName: from.first_name || null,
      lastName: from.last_name || null,
      role: isOwner(from.id) ? 'owner' : 'user',
      started: 1,
      blocked: 0,
    })
    .run();
}

export async function getUserRole(userId) {
  if (isOwner(userId)) return 'owner';
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.userId, userId))
    .all();
  if (rows && rows[0] && rows[0].role === 'admin') return 'admin';
  return 'user';
}

export async function isAdmin(userId) {
  const role = await getUserRole(userId);
  return role === 'admin' || role === 'owner';
}

export async function listAdmins() {
  const rows = await db.select().from(users).where(eq(users.role, 'admin')).all();
  return rows || [];
}

export async function setAdmin(userId, makeAdmin) {
  const existing = await db.select().from(users).where(eq(users.userId, userId)).all();
  if (existing && existing.length) {
    await db
      .update(users)
      .set({ role: makeAdmin ? 'admin' : 'user' })
      .where(eq(users.userId, userId))
      .run();
  } else {
    await db
      .insert(users)
      .values({
        userId,
        role: makeAdmin ? 'admin' : 'user',
        started: 0,
        blocked: 0,
      })
      .run();
  }
}

const BANNED_IDS_KEY = 'banned_user_ids_v1';

async function loadBannedIdList() {
  try {
    const rows = (await db.select().from(settings).where(eq(settings.key, BANNED_IDS_KEY)).all()) || [];
    if (!rows[0] || !rows[0].value) return [];
    const arr = JSON.parse(String(rows[0].value));
    return Array.isArray(arr) ? arr.map(Number).filter(Boolean) : [];
  } catch (_e) {
    return [];
  }
}

async function saveBannedIdList(ids) {
  const uniq = [];
  const seen = Object.create(null);
  for (let i = 0; i < (ids || []).length; i++) {
    const n = Number(ids[i]);
    if (!n || seen[n]) continue;
    seen[n] = 1;
    uniq.push(n);
  }
  // سقف معقول
  if (uniq.length > 500) uniq.length = 500;
  const value = JSON.stringify(uniq);
  const rows = (await db.select().from(settings).where(eq(settings.key, BANNED_IDS_KEY)).all()) || [];
  if (rows.length) {
    await db.update(settings).set({ value: value }).where(eq(settings.key, BANNED_IDS_KEY)).run();
  } else {
    await db.insert(settings).values({ key: BANNED_IDS_KEY, value: value }).run();
  }
}

export async function setBlocked(userId, blocked) {
  const uid = Number(userId);
  const existing = await db.select().from(users).where(eq(users.userId, uid)).all();
  if (existing && existing.length) {
    await db
      .update(users)
      .set({ blocked: blocked ? 1 : 0 })
      .where(eq(users.userId, uid))
      .run();
  } else {
    await db
      .insert(users)
      .values({ userId: uid, role: 'user', started: 0, blocked: blocked ? 1 : 0 })
      .run();
  }
  try {
    let ids = await loadBannedIdList();
    if (blocked) {
      if (ids.indexOf(uid) < 0) ids.unshift(uid);
    } else {
      ids = ids.filter(function (x) { return Number(x) !== uid; });
    }
    await saveBannedIdList(ids);
  } catch (e) {
    console.error('banned id list sync', e);
  }
}

export async function getUser(userId) {
  const rows = await db.select().from(users).where(eq(users.userId, userId)).all();
  return rows && rows[0] ? rows[0] : null;
}

/** لیست کاربران مسدود (blocked=1) — محدود برای جلوگیری از timeout */
export async function listBlockedUsers(limit) {
  const lim = Math.max(1, Math.min(Number(limit) || 80, 150));
  const out = [];
  const seen = Object.create(null);

  // 1) لیست سبک از settings
  try {
    const ids = await loadBannedIdList();
    for (let i = 0; i < ids.length && out.length < lim; i++) {
      const uid = Number(ids[i]);
      if (!uid || seen[uid]) continue;
      seen[uid] = 1;
      try {
        const rows = (await db.select().from(users).where(eq(users.userId, uid)).limit(1).all()) || [];
        if (rows[0] && (Number(rows[0].blocked) === 1 || rows[0].blocked === true)) {
          out.push(rows[0]);
        } else if (rows[0]) {
          // در لیست بود ولی دیگر بن نیست — بعداً تمیز می‌شود
        } else {
          out.push({ userId: uid, blocked: 1, username: null, firstName: null });
        }
      } catch (_e) {
        out.push({ userId: uid, blocked: 1 });
      }
    }
  } catch (e) {
    console.error('listBlockedUsers settings', e);
  }

  if (out.length >= lim) return out;

  // 2) نمونه‌گیری محدود از users (بدون full scan سنگین)
  try {
    let cursor = null;
    for (let page = 0; page < 6 && out.length < lim; page++) {
      let sample = [];
      if (cursor != null) {
        sample =
          (await db
            .select()
            .from(users)
            .where(sql`${users.userId} < ${cursor}`)
            .orderBy(desc(users.userId))
            .limit(250)
            .all()) || [];
      } else {
        sample =
          (await db.select().from(users).orderBy(desc(users.userId)).limit(250).all()) || [];
      }
      if (!sample.length) break;
      for (let i = 0; i < sample.length && out.length < lim; i++) {
        const u = sample[i];
        const b = u.blocked;
        const uid = Number(u.userId ?? u.user_id);
        if (!uid || seen[uid]) continue;
        if (!(b === 1 || b === true || b === '1' || Number(b) === 1)) continue;
        seen[uid] = 1;
        out.push(u);
      }
      cursor = Number(sample[sample.length - 1].userId ?? sample[sample.length - 1].user_id);
      if (sample.length < 250) break;
    }
  } catch (e) {
    console.error('listBlockedUsers sample', e);
  }

  // همگام‌سازی لیست سبک
  try {
    const ids = out.map(function (u) { return Number(u.userId ?? u.user_id); }).filter(Boolean);
    if (ids.length) await saveBannedIdList(ids);
  } catch (_e) {}

  return out;
}
