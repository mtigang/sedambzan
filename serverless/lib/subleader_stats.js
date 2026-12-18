/**
 * آمار سبک ساب‌لیدر — فقط کانال اختصاصی، حداکثر ۸۰۰۰ پیام اخیر همان کانال.
 * بدون اسکن سراسری و بدون content پیام.
 */
import { db } from 'sdk';
import { messages } from 'schema';
import { eq, desc } from 'sdk/db';

export const SL_STATS_WINDOW = 8000;

/**
 * @returns {Promise<Array<{id:number,status:string,reviewedBy:number|null,submittedAt:any,reviewedAt:any}>>}
 */
export async function loadChannelRecentMeta(channelKey) {
  const ck = String(channelKey || '');
  if (!ck) return [];
  try {
    const rows =
      (await db
        .select({
          id: messages.id,
          status: messages.status,
          reviewedBy: messages.reviewedBy,
          submittedAt: messages.submittedAt,
          reviewedAt: messages.reviewedAt,
        })
        .from(messages)
        .where(eq(messages.channelKey, ck))
        .orderBy(desc(messages.id))
        .limit(SL_STATS_WINDOW)
        .all()) || [];
    return rows;
  } catch (e) {
    console.error('loadChannelRecentMeta', ck, e);
    return [];
  }
}

function toMs(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') {
    // unix seconds vs ms
    return v < 1e12 ? v * 1000 : v;
  }
  const n = Number(v);
  if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t : null;
}

function dayStartTehranMs(nowMs) {
  // تقریبی: UTC+3:30 — فقط برای «امروز» نسبی کافی است
  const offset = 3.5 * 3600 * 1000;
  const local = new Date(nowMs + offset);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  return Date.UTC(y, m, d) - offset;
}

/**
 * تجمیع یک‌باره روی پنجرهٔ متا
 */
export function buildChannelPerfFromRows(rows, nowMs) {
  nowMs = nowMs || Date.now();
  const today0 = dayStartTehranMs(nowMs);
  const d7 = nowMs - 7 * 86400000;
  const d30 = nowMs - 30 * 86400000;

  const byAdmin = Object.create(null);
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let reviewed = 0;
  let lastActivity = null;

  function ensure(aid) {
    const id = String(aid);
    if (!byAdmin[id]) {
      byAdmin[id] = {
        adminId: Number(aid),
        reviewed: 0,
        approved: 0,
        rejected: 0,
        today: 0,
        d7: 0,
        d30: 0,
        durationSumMs: 0,
        durationN: 0,
        lastActivity: null,
      };
    }
    return byAdmin[id];
  }

  for (const r of rows || []) {
    const st = String(r.status || '');
    if (st === 'pending') {
      pending += 1;
      continue;
    }
    if (st !== 'approved' && st !== 'rejected') continue;
    reviewed += 1;
    if (st === 'approved') approved += 1;
    else rejected += 1;

    const rid = r.reviewedBy != null ? Number(r.reviewedBy) : null;
    const at = toMs(r.reviewedAt);
    if (at != null && (lastActivity == null || at > lastActivity)) lastActivity = at;

    if (rid != null && Number.isFinite(rid) && rid > 0) {
      const a = ensure(rid);
      a.reviewed += 1;
      if (st === 'approved') a.approved += 1;
      else a.rejected += 1;
      if (at != null) {
        if (a.lastActivity == null || at > a.lastActivity) a.lastActivity = at;
        if (at >= today0) a.today += 1;
        if (at >= d7) a.d7 += 1;
        if (at >= d30) a.d30 += 1;
        const sub = toMs(r.submittedAt);
        if (sub != null && at >= sub) {
          a.durationSumMs += at - sub;
          a.durationN += 1;
        }
      }
    }
  }

  const admins = Object.keys(byAdmin).map(function (k) {
    const a = byAdmin[k];
    const rate = a.reviewed > 0 ? Math.round((a.approved / a.reviewed) * 1000) / 10 : null;
    const avgMs = a.durationN > 0 ? Math.round(a.durationSumMs / a.durationN) : null;
    return {
      adminId: a.adminId,
      reviewed: a.reviewed,
      approved: a.approved,
      rejected: a.rejected,
      approvalRate: rate,
      avgReviewMs: avgMs,
      lastActivity: a.lastActivity,
      today: a.today,
      last7: a.d7,
      last30: a.d30,
    };
  });
  admins.sort(function (x, y) {
    return y.reviewed - x.reviewed;
  });

  return {
    windowSize: SL_STATS_WINDOW,
    sampleSize: (rows && rows.length) || 0,
    pending: pending,
    reviewed: reviewed,
    approved: approved,
    rejected: rejected,
    lastActivity: lastActivity,
    admins: admins,
  };
}

export async function getSubLeaderChannelPerf(channelKey) {
  const rows = await loadChannelRecentMeta(channelKey);
  return buildChannelPerfFromRows(rows, Date.now());
}

export function formatDuration(ms) {
  if (ms == null || !Number.isFinite(ms)) return 'نامشخص';
  if (ms < 60000) return Math.round(ms / 1000) + ' ثانیه';
  if (ms < 3600000) return Math.round(ms / 60000) + ' دقیقه';
  const h = Math.floor(ms / 3600000);
  const m = Math.round((ms % 3600000) / 60000);
  return h + 'س ' + m + 'د';
}

export function formatTs(ms) {
  if (ms == null || !Number.isFinite(ms)) return 'نامشخص';
  try {
    return new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  } catch (_e) {
    return 'نامشخص';
  }
}
