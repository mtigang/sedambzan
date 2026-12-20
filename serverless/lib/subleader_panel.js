/**
 * پنل این‌لاین ساب‌لیدر — فقط کانال اختصاصی
 */
import { DEFAULT_CHANNELS } from 'lib/config';
import { getSubLeaderChannel } from 'lib/subleader';
import {
  getSubLeaderChannelPerf,
  formatDuration,
  formatTs,
  SL_STATS_WINDOW,
} from 'lib/subleader_stats';
import { listAdminsByChannel, displayName, getUser, removeChannelAdmin } from 'lib/dbutil';
import { sanitizeMarkup } from 'lib/keyboards';

export async function requireSubLeaderChannel(userId) {
  const ck = await getSubLeaderChannel(userId);
  if (!ck || !DEFAULT_CHANNELS[ck]) return null;
  return ck;
}

export function slpMainKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'پیام‌های در انتظار', callback_data: 'slp:pending', style: 'primary' },
        { text: 'آمار کانال', callback_data: 'slp:chstats', style: 'primary' },
      ],
      [
        { text: 'مدیریت ادمین‌ها', callback_data: 'slp:admins', style: 'primary' },
        { text: 'شیفت‌های کانال', callback_data: 'slp:shifts', style: 'primary' },
      ],
      [
        { text: 'جستجوی پیام', callback_data: 'slp:search', style: 'primary' },
        { text: 'اطلاعیه به ادمین‌ها', callback_data: 'slp:ann', style: 'primary' },
      ],
    ],
  });
}

export function slpNavKeyboard(extraRows) {
  const rows = Array.isArray(extraRows) ? extraRows.slice() : [];
  rows.push([
    { text: 'بازگشت', callback_data: 'slp:home', style: 'primary' },
    { text: 'منوی اصلی', callback_data: 'slp:home', style: 'primary' },
  ]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function slpPerfKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'امروز', callback_data: 'slp:perf:today', style: 'primary' },
        { text: '۷ روز', callback_data: 'slp:perf:7', style: 'primary' },
      ],
      [
        { text: '۳۰ روز', callback_data: 'slp:perf:30', style: 'primary' },
        { text: 'رتبه‌بندی', callback_data: 'slp:rank', style: 'primary' },
      ],
      [{ text: 'بازگشت', callback_data: 'slp:home', style: 'primary' }],
    ],
  });
}

export function slpToolsKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'فراخوان کانال', callback_data: 'slp:tool:call', style: 'primary' }],
      [{ text: 'حذف پیام کانال', callback_data: 'slp:tool:del', style: 'danger' }],
      [{ text: 'بازگشت', callback_data: 'slp:home', style: 'primary' }],
    ],
  });
}

export async function buildHomeText(channelKey) {
  const title = (DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey;
  const perf = await getSubLeaderChannelPerf(channelKey);
  const todayTotal = (perf.admins || []).reduce(function (s, a) {
    return s + (a.today || 0);
  }, 0);
  return (
    'پنل مدیریت ساب‌لیدر\n\n' +
    'کانال: ' +
    title +
    '\n\n' +
    'وضعیت کلی (' +
    SL_STATS_WINDOW +
    ' پیام اخیر کانال):\n' +
    '• در انتظار: ' +
    perf.pending +
    '\n' +
    '• بررسی‌شده: ' +
    perf.reviewed +
    ' (تأیید ' +
    perf.approved +
    ' / رد ' +
    perf.rejected +
    ')\n' +
    '• عملکرد امروز: ' +
    todayTotal +
    ' بررسی\n' +
    '• آخرین فعالیت: ' +
    formatTs(perf.lastActivity) +
    '\n' +
    '• نمونه: ' +
    perf.sampleSize +
    ' / ' +
    SL_STATS_WINDOW
  );
}

export async function buildChannelStatsText(channelKey) {
  const title = (DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey;
  const perf = await getSubLeaderChannelPerf(channelKey);
  return (
    'آمار کانال «' +
    title +
    '»\n' +
    'بر اساس ' +
    SL_STATS_WINDOW +
    ' پیام اخیر کانال\n\n' +
    '• نمونه بارگذاری‌شده: ' +
    perf.sampleSize +
    '\n' +
    '• در انتظار (در نمونه): ' +
    perf.pending +
    '\n' +
    '• بررسی‌شده: ' +
    perf.reviewed +
    '\n' +
    '• تأیید: ' +
    perf.approved +
    '\n' +
    '• رد: ' +
    perf.rejected +
    '\n' +
    '• آخرین فعالیت: ' +
    formatTs(perf.lastActivity)
  );
}

export async function buildPerfSummaryText(channelKey, mode) {
  const title = (DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey;
  const perf = await getSubLeaderChannelPerf(channelKey);
  const admins = perf.admins || [];
  let lines =
    'عملکرد ادمین‌ها — «' +
    title +
    '»\n' +
    'بر اساس ' +
    SL_STATS_WINDOW +
    ' پیام اخیر کانال\n\n';

  if (!admins.length) {
    return lines + 'داده کافی نیست.';
  }

  function field(a) {
    if (mode === 'today') return a.today;
    if (mode === '7') return a.last7;
    if (mode === '30') return a.last30;
    return a.reviewed;
  }
  const label =
    mode === 'today' ? 'امروز' : mode === '7' ? '۷ روز' : mode === '30' ? '۳۰ روز' : mode === 'rank' ? 'رتبه‌بندی کل نمونه' : 'کل نمونه';

  const sorted = admins.slice().sort(function (x, y) {
    return field(y) - field(x);
  });
  lines += 'بازه: ' + label + '\n\n';
  for (let i = 0; i < Math.min(sorted.length, 15); i++) {
    const a = sorted[i];
    const n = field(a);
    if (!n && mode) continue;
    lines +=
      i +
      1 +
      ') `' +
      a.adminId +
      '`\n' +
      '   بررسی: ' +
      n +
      ' | تأیید: ' +
      a.approved +
      ' | رد: ' +
      a.rejected +
      '\n' +
      '   نرخ تأیید: ' +
      (a.approvalRate != null ? a.approvalRate + '%' : 'نامشخص') +
      '\n' +
      '   میانگین زمان: ' +
      formatDuration(a.avgReviewMs) +
      '\n' +
      '   آخرین: ' +
      formatTs(a.lastActivity) +
      '\n\n';
  }
  return lines.slice(0, 3900);
}

export async function buildAdminDetailText(channelKey, adminId) {
  const perf = await getSubLeaderChannelPerf(channelKey);
  const a = (perf.admins || []).find(function (x) {
    return Number(x.adminId) === Number(adminId);
  });
  let name = String(adminId);
  try {
    const u = await getUser(adminId);
    name = displayName(u, adminId);
  } catch (_e) {}
  if (!a) {
    return (
      'ادمین: ' +
      name +
      '\n🆔 ' +
      adminId +
      '\n\nدر ' +
      SL_STATS_WINDOW +
      ' پیام اخیر این کانال بررسی ثبت‌شده‌ای یافت نشد.\nداده کافی نیست.'
    );
  }
  return (
    'جزئیات ادمین\n' +
    name +
    '\n🆔 ' +
    adminId +
    '\n\n' +
    'بر اساس ' +
    SL_STATS_WINDOW +
    ' پیام اخیر کانال:\n' +
    '• بررسی: ' +
    a.reviewed +
    '\n' +
    '• تأیید: ' +
    a.approved +
    '\n' +
    '• رد: ' +
    a.rejected +
    '\n' +
    '• نرخ تأیید: ' +
    (a.approvalRate != null ? a.approvalRate + '%' : 'نامشخص') +
    '\n' +
    '• میانگین زمان بررسی: ' +
    formatDuration(a.avgReviewMs) +
    '\n' +
    '• امروز: ' +
    a.today +
    ' | ۷روز: ' +
    a.last7 +
    ' | ۳۰روز: ' +
    a.last30 +
    '\n' +
    '• آخرین فعالیت: ' +
    formatTs(a.lastActivity)
  );
}

export async function buildAdminsListText(channelKey) {
  const title = (DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey;
  const admins = (await listAdminsByChannel(channelKey)) || [];
  let t = 'مدیریت ادمین‌ها — «' + title + '»\nتعداد: ' + admins.length + '\n\n';
  for (let i = 0; i < admins.length; i++) {
    const a = admins[i];
    const uid = a.userId != null ? a.userId : a.user_id;
    t += i + 1 + '. ' + (a.display || '—') + '\n   🆔 ' + uid + '\n\n';
  }
  if (!admins.length) t += 'ادمینی ثبت نشده است.\n';
  t += '\nاز دکمه‌های زیر برای افزودن یا حذف استفاده کنید.';
  return t.slice(0, 3500);
}

export function buildAdminsInline(channelKey, admins) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '➕ افزودن ادمین', callback_data: 'slp:addadmin', style: 'primary' },
        { text: '🗑 حذف ادمین', callback_data: 'slp:deladmin', style: 'primary' },
      ],
      [{ text: 'بازگشت', callback_data: 'slp:home', style: 'primary' }],
    ],
  });
}


export function slpAdminDetailKeyboard(adminId) {
  const aid = Number(adminId);
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '🚫 دیس / حذف ادمین', callback_data: 'slp:adel:' + aid, style: 'danger' }],
      [{ text: 'مدیریت ادمین‌ها', callback_data: 'slp:admins', style: 'primary' }],
      [{ text: 'بازگشت', callback_data: 'slp:home', style: 'primary' }],
    ],
  });
}

export function slpAdelConfirmKeyboard(adminId) {
  const aid = Number(adminId);
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '✅ بله، حذف شود', callback_data: 'slp:adel_yes:' + aid, style: 'danger' },
        { text: 'انصراف', callback_data: 'slp:admin:' + aid, style: 'primary' },
      ],
      [{ text: 'مدیریت ادمین‌ها', callback_data: 'slp:admins', style: 'primary' }],
    ],
  });
}

export function buildHelpText() {
  return (
    'راهنمای پنل ساب‌لیدر\n\n' +
    '• همه آمار فقط برای کانال شماست.\n' +
    '• سقف بررسی آماری: ' +
    SL_STATS_WINDOW +
    ' پیام اخیر همان کانال.\n' +
    '• پیام‌های در انتظار همان صف بررسی فعلی است.\n' +
    '• برای هر عملیات حساس، دسترسی دوباره از سرور چک می‌شود.\n' +
    '• منوی اصلی را از دکمه بازگشت باز کنید.'
  );
}
