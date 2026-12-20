/**
 * Cloudflare-native port of the Telegram Serverless users module.
 * All SQL is parameterized; OWNER_IDS are supplied by Worker configuration.
 */

const BANNED_IDS_KEY = "banned_user_ids_v1";

export function createUsersRepository(db, ownerIds = []) {
  const owners = new Set(ownerIds.map(Number));

  function isOwner(userId) {
    return owners.has(Number(userId));
  }

  async function loadBannedIdList() {
    try {
      const row = await db.first("SELECT value FROM settings WHERE key = ?", [BANNED_IDS_KEY]);
      if (!row?.value) return [];
      const value = JSON.parse(String(row.value));
      return Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : [];
    } catch {
      return [];
    }
  }

  async function saveBannedIdList(ids) {
    const unique = [...new Set((ids || []).map(Number).filter((n) => Number.isFinite(n) && n !== 0))].slice(0, 500);
    await db.run(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      [BANNED_IDS_KEY, JSON.stringify(unique)]
    );
  }

  async function upsertUser(from) {
    if (!from?.id) return;
    const existing = await db.first("SELECT role FROM users WHERE user_id = ?", [Number(from.id)]);
    const oldRole = existing?.role;
    const role = isOwner(from.id)
      ? "owner"
      : oldRole === "admin" || oldRole === "subleader"
        ? oldRole
        : oldRole || "user";

    await db.run(
      `INSERT INTO users (user_id, username, first_name, last_name, role, started, blocked, last_seen)
       VALUES (?, ?, ?, ?, ?, 1, 0, unixepoch())
       ON CONFLICT(user_id) DO UPDATE SET
         username = excluded.username,
         first_name = excluded.first_name,
         last_name = excluded.last_name,
         role = ?,
         last_seen = unixepoch()`,
      [
        Number(from.id), from.username || null, from.first_name || null,
        from.last_name || null, isOwner(from.id) ? "owner" : "user", role,
      ]
    );
  }

  async function getUserRole(userId) {
    if (isOwner(userId)) return "owner";
    const row = await db.first("SELECT role FROM users WHERE user_id = ?", [Number(userId)]);
    return row?.role === "admin" ? "admin" : "user";
  }

  async function isAdmin(userId) {
    const role = await getUserRole(userId);
    return role === "admin" || role === "owner";
  }

  async function listAdmins() {
    return db.all("SELECT * FROM users WHERE role = 'admin'");
  }

  async function setAdmin(userId, makeAdmin) {
    await db.run(
      `INSERT INTO users (user_id, role, started, blocked)
       VALUES (?, ?, 0, 0)
       ON CONFLICT(user_id) DO UPDATE SET role = excluded.role`,
      [Number(userId), makeAdmin ? "admin" : "user"]
    );
  }

  async function setBlocked(userId, blocked) {
    const uid = Number(userId);
    await db.run(
      `INSERT INTO users (user_id, role, started, blocked)
       VALUES (?, 'user', 0, ?)
       ON CONFLICT(user_id) DO UPDATE SET blocked = excluded.blocked`,
      [uid, blocked ? 1 : 0]
    );
    const ids = await loadBannedIdList();
    const next = blocked
      ? [uid, ...ids.filter((id) => Number(id) !== uid)]
      : ids.filter((id) => Number(id) !== uid);
    try {
      await saveBannedIdList(next);
    } catch (error) {
      console.error("banned id list sync failed", String(error?.message || error));
    }
  }

  async function getUser(userId) {
    return db.first("SELECT * FROM users WHERE user_id = ?", [Number(userId)]);
  }

  async function listBlockedUsers(limit = 80) {
    const max = Math.max(1, Math.min(Number(limit) || 80, 150));
    const out = [];
    const seen = new Set();
    const ids = await loadBannedIdList();

    for (const rawId of ids) {
      if (out.length >= max) break;
      const uid = Number(rawId);
      if (!uid || seen.has(uid)) continue;
      seen.add(uid);
      const row = await db.first("SELECT * FROM users WHERE user_id = ?", [uid]);
      if (row && Number(row.blocked) === 1) out.push(row);
      else if (!row) out.push({ user_id: uid, blocked: 1, username: null, first_name: null });
    }

    let cursor = null;
    for (let page = 0; page < 6 && out.length < max; page++) {
      const rows = cursor == null
        ? await db.all("SELECT * FROM users ORDER BY user_id DESC LIMIT 250")
        : await db.all("SELECT * FROM users WHERE user_id < ? ORDER BY user_id DESC LIMIT 250", [cursor]);
      if (!rows.length) break;
      for (const row of rows) {
        const uid = Number(row.user_id);
        if (!uid || seen.has(uid) || Number(row.blocked) !== 1) continue;
        seen.add(uid);
        out.push(row);
        if (out.length >= max) break;
      }
      cursor = Number(rows[rows.length - 1].user_id);
      if (rows.length < 250) break;
    }

    try {
      if (out.length) await saveBannedIdList(out.map((row) => Number(row.user_id)));
    } catch {}
    return out;
  }

  return Object.freeze({
    isOwner, upsertUser, getUserRole, isAdmin, listAdmins, setAdmin,
    setBlocked, getUser, listBlockedUsers,
  });
}
