/**
 * Cloudflare-native subleader repository.
 *
 * Telegram delivery/notification concerns stay in the Worker service layer;
 * this module owns only D1 persistence and authorization decisions.
 */
export function createSubleadersRepository(db, {
  ownerIds = [],
  defaultChannels = {},
} = {}) {
  const owners = new Set(ownerIds.map(Number));

  async function getRecord(userId) {
    return db.first(
      "SELECT user_id, channel_key, status, created_by, created_at FROM sub_leaders WHERE user_id = ?",
      [Number(userId)]
    );
  }

  async function getChannel(userId) {
    const row = await getRecord(userId);
    return row?.status === "active" ? row.channel_key : null;
  }

  async function isActive(userId) {
    return Boolean(await getChannel(userId));
  }

  async function listAll() {
    return db.all(
      "SELECT user_id, channel_key, status, created_by, created_at FROM sub_leaders ORDER BY user_id"
    );
  }

  async function listActive() {
    return db.all(
      "SELECT user_id, channel_key, status, created_by, created_at FROM sub_leaders WHERE status = 'active' ORDER BY user_id"
    );
  }

  async function upsert(userId, channelKey, createdBy = null) {
    const uid = Number(userId);
    if (!Number.isSafeInteger(uid) || uid <= 0 || !channelKey) {
      throw new Error("invalid");
    }
    if (owners.has(uid)) throw new Error("owner");
    if (!Object.hasOwn(defaultChannels, channelKey)) throw new Error("channel");

    const user = await db.first(
      "SELECT blocked FROM users WHERE user_id = ?",
      [uid]
    );
    if (user && Number(user.blocked) === 1) throw new Error("blocked");

    const existing = await getRecord(uid);
    await db.run(
      `INSERT INTO sub_leaders (user_id, channel_key, status, created_by)
       VALUES (?, ?, 'active', ?)
       ON CONFLICT(user_id) DO UPDATE SET
         channel_key = excluded.channel_key,
         status = 'active',
         created_by = COALESCE(excluded.created_by, sub_leaders.created_by)`,
      [uid, String(channelKey), createdBy == null ? null : Number(createdBy)]
    );

    await db.run(
      "UPDATE users SET role = 'subleader' WHERE user_id = ?",
      [uid]
    );

    return {
      userId: uid,
      channelKey: String(channelKey),
      status: "active",
      createdBy: createdBy == null ? existing?.created_by ?? null : Number(createdBy),
    };
  }

  async function deactivate(userId) {
    const uid = Number(userId);
    const existing = await getRecord(uid);
    if (!existing) return false;

    await db.run(
      "UPDATE sub_leaders SET status = 'inactive' WHERE user_id = ?",
      [uid]
    );

    const admin = await db.first(
      "SELECT 1 AS found FROM channel_admins WHERE user_id = ? LIMIT 1",
      [uid]
    );
    await db.run(
      "UPDATE users SET role = ? WHERE user_id = ?",
      [admin ? "admin" : "user", uid]
    );
    return true;
  }

  async function assertChannel(userId, channelKey) {
    const assigned = await getChannel(userId);
    if (!assigned) return { ok: false, reason: "inactive" };
    if (channelKey && assigned !== channelKey) {
      return { ok: false, reason: "channel_mismatch", channelKey: assigned };
    }
    return { ok: true, channelKey: assigned };
  }

  async function listChannelAdmins(channelKey) {
    return db.all(
      `SELECT u.*
       FROM channel_admins ca
       JOIN users u ON u.user_id = ca.user_id
       WHERE ca.channel_key = ?
       ORDER BY ca.id`,
      [String(channelKey)]
    );
  }

  async function channelStats(channelKey) {
    const rows = await db.all(
      `SELECT status, COUNT(*) AS count
       FROM messages
       WHERE channel_key = ?
       GROUP BY status`,
      [String(channelKey)]
    );
    const stats = { total: 0, pending: 0, approved: 0, rejected: 0 };
    for (const row of rows) {
      const count = Number(row.count) || 0;
      stats.total += count;
      if (row.status === "pending" || row.status === "publishing") stats.pending += count;
      if (row.status === "approved") stats.approved += count;
      if (row.status === "rejected") stats.rejected += count;
    }
    return stats;
  }

  return Object.freeze({
    getRecord,
    getChannel,
    isActive,
    listAll,
    listActive,
    upsert,
    deactivate,
    assertChannel,
    listChannelAdmins,
    channelStats,
  });
}
