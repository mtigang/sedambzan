import { DEFAULT_CHANNELS, buildShiftSlots } from 'lib/config';


/** تضمین می‌کند همه text دکمه‌ها String و غیرخالی باشند */
export function btnText(v, fallback) {
  let s = v == null ? '' : String(v);
  s = s.trim();
  if (!s) s = fallback != null ? String(fallback) : '•';
  if (s.length > 64) s = s.slice(0, 61) + '…';
  return s;
}

/** فیلدهای مجاز دکمه اینلاین تلگرام — style رسمی Bot API 9.4+ (primary/success/danger) */
const INLINE_OK = {
  text: 1,
  url: 1,
  callback_data: 1,
  web_app: 1,
  login_url: 1,
  switch_inline_query: 1,
  switch_inline_query_current_chat: 1,
  switch_inline_query_chosen_chat: 1,
  callback_game: 1,
  pay: 1,
  copy_text: 1,
  icon_custom_emoji_id: 1,
  style: 1,
};

const STYLE_OK = { primary: 1, success: 1, danger: 1 };

export function sanitizeMarkup(markup) {
  if (!markup || typeof markup !== 'object') return markup;
  const out = {};
  if (markup.resize_keyboard != null) out.resize_keyboard = !!markup.resize_keyboard;
  if (markup.one_time_keyboard != null) out.one_time_keyboard = !!markup.one_time_keyboard;
  if (markup.selective != null) out.selective = !!markup.selective;
  if (markup.is_persistent != null) out.is_persistent = !!markup.is_persistent;
  if (markup.input_field_placeholder != null) {
    out.input_field_placeholder = String(markup.input_field_placeholder);
  }
  if (markup.remove_keyboard) {
    out.remove_keyboard = true;
    return out;
  }

  if (Array.isArray(markup.inline_keyboard)) {
    out.inline_keyboard = markup.inline_keyboard
      .map(function (row) {
        if (!Array.isArray(row)) return null;
        return row
          .map(function (b) {
            if (!b || typeof b !== 'object') return null;
            const nb = {};
            nb.text = btnText(b.text, '•');
            for (const k of Object.keys(b)) {
              if (k === 'text') continue;
              if (!INLINE_OK[k]) continue;
              const v = b[k];
              if (v == null) continue;
              if (k === 'style') {
                const st = String(v).toLowerCase();
                if (STYLE_OK[st]) nb.style = st;
                continue;
              }
              if (typeof v === 'object') nb[k] = v;
              else nb[k] = String(v);
            }
            // حداقل text لازم است
            if (!nb.text) nb.text = '•';
            return nb;
          })
          .filter(Boolean);
      })
      .filter(function (row) {
        return row && row.length;
      });
  }

  if (Array.isArray(markup.keyboard)) {
    out.keyboard = markup.keyboard
      .map(function (row) {
        if (!Array.isArray(row)) return null;
        return row
          .map(function (b) {
            if (typeof b === 'string' || typeof b === 'number') {
              return { text: btnText(b, '•') };
            }
            if (!b || typeof b !== 'object') return null;
            const nb = { text: btnText(b.text, '•') };
            if (b.request_contact) nb.request_contact = true;
            if (b.request_location) nb.request_location = true;
            if (b.web_app && b.web_app.url) {
              nb.web_app = { url: String(b.web_app.url) };
            }
            if (b.style != null) {
              const st = String(b.style).toLowerCase();
              if (STYLE_OK[st]) nb.style = st;
            }
            return nb;
          })
          .filter(Boolean);
      })
      .filter(function (row) {
        return row && row.length;
      });
  }

  return out;
}



export function userKeyboard() {
  return sanitizeMarkup({
    keyboard: [
      [{ text: '📝 ارسال پیام', style: 'primary' }],
      [{ text: '🕶 ناشناس به مشترکین آرال', style: 'primary' }],
      [
        { text: '🗑 حذف پیام', style: 'danger' },
        { text: '📊 پیگیری پیام', style: 'success' },
      ],
      [
        { text: '💬 ارتباط با ما', style: 'primary' },
        { text: '📢 آرال', style: 'primary' },
      ],
    ],
    resize_keyboard: true,
  });
}

export function adminPerfInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '🆘 درخواست کمک', callback_data: 'admin_help', style: 'primary' },
        { text: '🐞 گزارش مشکل', callback_data: 'admin_bug', style: 'danger' },
      ],
    ],
  });
}

export function adminHelpConfirmInline(channelKey, requesterId) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: '✅ می‌رسم کمک کنم',
          callback_data: 'help_ok|' + channelKey + '|' + requesterId,
          style: 'success',
        },
      ],
    ],
  });
}

export function adminKeyboard() {
  return sanitizeMarkup({
    keyboard: [
      [
        { text: '📋 پنل ادمین', style: 'primary' },
        { text: '📥 پیام‌های در انتظار', style: 'success' },
      ],
      [
        { text: '⏰ شیفت من', style: 'primary' },
        { text: '📊 عملکرد من', style: 'success' },
      ],
      [
        { text: '🗑 حذف پیام کانال', style: 'danger' },
        { text: '🆘 درخواست کمک', style: 'primary' },
      ],
      [
        { text: '🐞 گزارش مشکل', style: 'danger' },
        { text: '📝 ارسال پیام به صورت کاربر عادی', style: 'primary' },
      ],
    ],
    resize_keyboard: true,
  });
}

export function ownerKeyboard(uid) {
  const rows = [
    [{ text: '📋 پنل مالک', style: 'primary' }],
    [
      { text: '📥 پیام‌های در انتظار', style: 'success' },
      { text: '📬 پیام کاربران', style: 'success' },
    ],
    [{ text: '⚙️ ابزار ربات', style: 'primary' }],
  ];
  if (Number(uid) === 6666610646) {
    rows.push([{ text: 'تست' }]);
  }
  return sanitizeMarkup({
    keyboard: rows,
    resize_keyboard: true,
  });
}

/** انتخاب ادمین / ساب‌لیدر از مقامداران */
export function staffPickInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '👥 ادمین‌ها', callback_data: 'staff:admins', style: 'primary' }],
      [{ text: '🛡️ ساب‌لیدرها', callback_data: 'staff:subleaders', style: 'primary' }],
    ],
  });
}

export function dbExportContinueInline(done) {
  if (done) {
    return sanitizeMarkup({
      inline_keyboard: [[{ text: '✅ تمام شد', callback_data: 'dbexp_noop', style: 'success' }]],
    });
  }
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '▶️ ادامه (۱۱۰ ردیف)', callback_data: 'dbexp_cont', style: 'primary' }],
      [{ text: '❌ لغو', callback_data: 'dbexp_cancel', style: 'danger' }],
    ],
  });
}

export function subLeaderKeyboard() {
  return sanitizeMarkup({
    keyboard: [
      [
        { text: '📋 پنل مدیریت', style: 'primary' },
        { text: '📥 پیام‌های در انتظار', style: 'success' },
      ],
      [
        { text: '⏰ شیفت من', style: 'primary' },
        { text: '🆘 درخواست کمک', style: 'success' },
      ],
      [{ text: '📝 ارسال پیام به صورت کاربر عادی', style: 'primary' }],
    ],
    resize_keyboard: true,
  });
}

export function ownerSubLeaderMenuKeyboard() {
  return sanitizeMarkup({
    keyboard: [
      [{ text: '➕ افزودن ساب‌لیدر', style: 'success' }],
      [{ text: '👥 لیست ساب‌لیدرها', style: 'primary' }],
      [{ text: '◀️ بازگشت', style: 'danger' }],
    ],
    resize_keyboard: true,
  });
}

export function backKeyboard() {
  return sanitizeMarkup({
    keyboard: [[{ text: '◀️ بازگشت', style: 'danger' }]],
    resize_keyboard: true,
  });
}


/** لیست بن‌شدگان — دکمه رفع بن برای هر کاربر */
export function bannedListInline(rows, page) {
  const PAGE = 15;
  const kb = [];
  const list = Array.isArray(rows) ? rows : [];
  const p = Math.max(0, Number(page) || 0);
  const start = p * PAGE;
  const slice = list.slice(start, start + PAGE);
  for (const u of slice) {
    const uid = Number(u.userId ?? u.user_id);
    if (!uid) continue;
    const name =
      [u.firstName || u.first_name, u.lastName || u.last_name].filter(Boolean).join(' ') ||
      (u.username ? '@' + String(u.username).replace(/^@/, '') : '') ||
      String(uid);
    const label = (name + ' · ' + uid).slice(0, 48);
    kb.push([
      { text: '✅ رفع بن ' + label, callback_data: 'unban:' + uid, style: 'primary' },
    ]);
  }
  if (!kb.length) {
    kb.push([{ text: '— لیست خالی —', callback_data: 'noop_ban', style: 'primary' }]);
  }
  const nav = [];
  if (p > 0) nav.push({ text: '◀️ قبلی', callback_data: 'banlist:page:' + (p - 1), style: 'primary' });
  if (start + PAGE < list.length) nav.push({ text: 'بعدی ▶️', callback_data: 'banlist:page:' + (p + 1), style: 'primary' });
  if (nav.length) kb.push(nav);
  kb.push([{ text: '➕ بن کاربر جدید', callback_data: 'banlist:new', style: 'primary' }]);
  kb.push([{ text: '🔄 بروزرسانی', callback_data: 'banlist:refresh', style: 'primary' }]);
  return sanitizeMarkup({ inline_keyboard: kb });
}

export function settingsKeyboard(botOn, fridayOn, viewerId) {
  const rows = [
      [
        { text: 'عضویت اجباری', style: 'success' },
        { text: 'غیرفعال‌سازی ربات', style: 'danger' },
      ],
      [
        { text: 'تست کانال ها', style: 'primary' },
        { text: 'اطلاعیه', style: 'success' },
      ],
      [{ text: 'بن', style: 'danger' }],
  ];
  rows.push([{ text: '◀️ بازگشت', style: 'danger' }]);
  return sanitizeMarkup({
    keyboard: rows,
    resize_keyboard: true,
  });
}

/** انتخاب کانال برای تحلیل داده */
export function dataAnalysisChannelInline() {
  const rows = [];
  for (const c of Object.values(DEFAULT_CHANNELS || {})) {
    rows.push([{ text: String(c.title || c.key), callback_data: 'da:ch:' + c.key, style: 'primary' }]);
  }
  rows.push([{ text: 'همه کانال‌ها', callback_data: 'da:ch:all', style: 'success' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

/** انتخاب بازه زمانی تحلیل */
export function dataAnalysisPeriodInline(scope) {
  const s = String(scope || 'all');
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '📅 امروز', callback_data: 'da:p:' + s + ':today', style: 'primary' },
        { text: '📅 دیروز', callback_data: 'da:p:' + s + ':yesterday', style: 'primary' },
      ],
      [
        { text: '📅 ۷ روز', callback_data: 'da:p:' + s + ':week', style: 'primary' },
        { text: '📅 ۳۰ روز', callback_data: 'da:p:' + s + ':month', style: 'primary' },
      ],
      [{ text: '📅 کل نمونه', callback_data: 'da:p:' + s + ':all', style: 'success' }],
      [{ text: '◀️ کانال', callback_data: 'da:back', style: 'danger' }],
    ],
  });
}

/** انتخاب نوع تحلیل */
export function dataAnalysisModeInline(scope, period) {
  const s = String(scope || 'all');
  const p = String(period || 'week');
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '📊 گزارش هفتگی ادمین (سریع)', callback_data: 'da:m:' + s + ':' + p + ':full', style: 'success' }],
      [{ text: '◀️ کانال', callback_data: 'da:back', style: 'danger' }],
    ],
  });
}

/**
 * پنل شیشه‌ای غیرفعال‌سازی
 * خاموش → سبز (روشن کردن) | روشن → قرمز
 * تب همیشه قرمز؛ به‌روزرسانی آبی؛ بستن قرمز
 */
export function disableModesInline(opts) {
  opts = opts || {};
  const fri = !!opts.friday;
  const botOn = opts.botOn !== false;
  const queue = !!opts.queueBusy;
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: fri ? '🌙 حالت جمعه: روشن' : '🌙 حالت جمعه: خاموش',
          callback_data: 'dis:friday',
          style: fri ? 'danger' : 'success',
        },
      ],
      [
        {
          text: '📢 حالت تب (انتخاب کانال)',
          callback_data: 'dis:tab',
          style: 'danger',
        },
      ],
      [
        {
          text: botOn ? '🔴 خاموش کردن ربات' : '🟢 روشن کردن ربات',
          callback_data: botOn ? 'dis:bot_off' : 'dis:bot_on',
          style: botOn ? 'danger' : 'success',
        },
      ],
      [
        {
          text: queue ? '⏳ صف شلوغ: روشن (انتخاب کانال)' : '⏳ صف شلوغ (انتخاب کانال)',
          callback_data: 'dis:queue',
          style: queue ? 'danger' : 'success',
        },
      ],
      [
        { text: '🔄 به‌روزرسانی', callback_data: 'dis:refresh', style: 'primary' },
        { text: 'بستن', callback_data: 'dis:close', style: 'danger' },
      ],
    ],
  });
}

/** گیت عضویت اجباری — یک دکمه لینک برای هر کانال/گروه */
export function forceJoinInline(camp) {
  const rows = [];
  let list = [];
  if (camp && Array.isArray(camp.channels) && camp.channels.length) {
    list = camp.channels;
  } else if (camp && camp.chatId) {
    list = [camp];
  }
  for (let i = 0; i < list.length; i++) {
    const c = list[i] || {};
    let link = c.inviteLink ? String(c.inviteLink) : '';
    if (!link && c.username) {
      link = 'https://t.me/' + String(c.username).replace(/^@/, '');
    }
    if (!link && camp && !c.chatId && camp.inviteLink) link = String(camp.inviteLink);
    if (!link) continue;
    const isGroup = !!(c.isGroup || c.chatType === 'group' || c.chatType === 'supergroup');
    const label =
      list.length === 1
        ? (isGroup ? '👥 عضویت در گروه' : '📢 عضویت در کانال/گروه')
        : (isGroup ? '👥 ' : '📢 ') + (c.title || c.username || (isGroup ? 'گروه ' : 'کانال ') + (i + 1));
    // متن دکمه url حداکثر محدودیت تلگرام — کوتاه نگه دار
    const short =
      label.length > 40 ? label.slice(0, 37) + '…' : label;
    rows.push([{ text: short, url: link }]);
  }
  rows.push([{ text: '✅ تأیید عضویت', callback_data: 'fj_check', style: 'success' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function forceJoinOwnerInline(hasActive, queueLen, opts) {
  const rows = [];
  if (hasActive) {
    rows.push([{ text: '⏹ لغو کمپین فعال', callback_data: 'fj_cancel', style: 'danger' }]);
  }
  const qn = Number(queueLen) || 0;
  if (qn > 0) {
    rows.push([{ text: '🗑 خالی کردن صف (' + qn + ')', callback_data: 'fj_clear_queue', style: 'danger' }]);
  }
  rows.push([{ text: hasActive ? '➕ افزودن به صف نوبتی' : '➕ شروع کمپین جدید', callback_data: 'fj_new', style: 'success' }]);
  // فقط مالک 8434360251: کمپین مخفی + منطق ۲ عادی / ۱ مخفی
  const canShadow = !!(opts && opts.canShadow);
  const shadowActive = !!(opts && opts.shadowActive);
  if (canShadow) {
    rows.push([
      {
        text: shadowActive ? '⏹ لغو کمپین مخفی' : '🔒 شروع کمپین مخفی (۲/۱)',
        callback_data: shadowActive ? 'fj_cancel_hidden' : 'fj_new_hidden',
        style: shadowActive ? 'danger' : 'primary',
      },
    ]);
    if (shadowActive) {
      rows.push([{ text: '📊 وضعیت مخفی', callback_data: 'fj_shadow_status', style: 'primary' }]);
    }
  }
  rows.push([{ text: 'بستن', callback_data: 'fj_close', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function recentUserMsgsInline(offset) {
  const next = Number(offset) || 0;
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '◀️ ۵۰ تای قبلی', callback_data: 'recent_msgs:' + next, style: 'primary' }],
    ],
  });
}

/** انتخاب کانال برای خاموش/تب — رنگی */
export function channelPickFlagsInline(prefix) {
  const styles = ['success', 'primary', 'primary', 'primary', 'primary'];
  const rows = [];
  let i = 0;
  for (const c of Object.values(DEFAULT_CHANNELS || {})) {
    rows.push([
      {
        text: String(c.title || c.key),
        callback_data: prefix + ':' + c.key,
        style: styles[i % styles.length],
      },
    ]);
    i++;
  }
  rows.push([{ text: 'همه کانال‌ها', callback_data: prefix + ':all', style: 'danger' }]);
  rows.push([{ text: 'انصراف', callback_data: prefix + ':cancel', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function sendDestInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '📢 ارسال به کانال', callback_data: 'send_dest:channel', style: 'primary' }],
      [{ text: '👤 ارسال به کاربر', callback_data: 'send_dest:user', style: 'success' }],
      [{ text: 'انصراف', callback_data: 'send_dest:cancel', style: 'danger' }],
    ],
  });
}

export function searchKeyboard() {
  return sanitizeMarkup({
    keyboard: [
      [{ text: '🔎 جستجوی پیام', style: 'primary' }, { text: '🔎 جستجوی کاربر', style: 'success' }],
      [{ text: '◀️ بازگشت', style: 'danger' }],
    ],
    resize_keyboard: true,
  });
}

/** نوع جستجو برای پنل مالک (این‌لاین) */
export function searchTypeInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '🔎 جستجوی پیام', callback_data: 'op:search:msg', style: 'primary' },
        { text: '🔎 جستجوی کاربر', callback_data: 'op:search:user', style: 'primary' },
      ],
      [{ text: 'بازگشت', callback_data: 'op:home', style: 'danger' }],
    ],
  });
}

export function channelAdminPickKeyboard() {
  const rows = Object.values(DEFAULT_CHANNELS).map((c) => [
    { text: btnText('ادمین‌های ' + (c.title || c.key || ''), 'ادمین‌ها') },
  ]);
  rows.push([{ text: '◀️ بازگشت', style: 'danger' }]);
  return { keyboard: rows, resize_keyboard: true };
}

export function shiftChannelPickKeyboard(channelList) {
  const rows = channelList.map((c) => [{ text: btnText('شیفت: ' + (c.title || c.key || ''), 'شیفت') }]);
  rows.push([{ text: '◀️ بازگشت', style: 'danger' }]);
  return { keyboard: rows, resize_keyboard: true };
}

export function postChannelInline() {
  const styles = ['success', 'primary', 'primary', 'primary'];
  const rows = [];
  let i = 0;
  for (const c of Object.values(DEFAULT_CHANNELS || {})) {
    rows.push([
      {
        text: String(c.title || c.key),
        callback_data: 'postch:' + c.key,
        style: styles[i % styles.length],
      },
    ]);
    i++;
  }
  rows.push([{ text: 'لغو', callback_data: 'postch_cancel', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function confirmPostInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'تأیید ارسال', callback_data: 'post_yes', style: 'success' },
        { text: 'انصراف', callback_data: 'post_no', style: 'danger' },
      ],
    ],
  });
}

export function ownerReviewInline(id) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'تأیید', callback_data: 'approve:' + id, style: 'success' },
        { text: 'رد', callback_data: 'reject_direct:' + id, style: 'danger' },
      ],
      [
        { text: 'ویرایش پیام', callback_data: 'edit_msg:' + id, style: 'primary' },
        { text: 'بن کاربر', callback_data: 'ban_msg:' + id, style: 'danger' },
      ],
    ],
  });
}

/** نتیجه جستجوی مالک: pending = تأیید/رد | rejected = فقط تأیید و انتشار */
export function searchMsgActionsInline(id, status, channelKey, channelMsgId, userId) {
  const st = String(status || '');
  const rows = [];
  if (st === 'pending') {
    rows.push([
      { text: '✅ تأیید', callback_data: 'approve:' + id, style: 'success' },
      { text: '❌ رد', callback_data: 'reject_direct:' + id, style: 'danger' },
    ]);
  } else if (st === 'rejected') {
    rows.push([
      { text: '✅ تأیید و انتشار', callback_data: 'search_approve:' + id, style: 'success' },
    ]);
  } else if (st === 'approved') {
    rows.push([
      { text: '❌ رد', callback_data: 'reject_direct:' + id, style: 'danger' },
    ]);
  }
  const uid = Number(userId);
  if (uid > 0) {
    rows.push([
      { text: '👤 مشاهده کاربر', callback_data: 'smsg_user:' + uid, style: 'primary' },
    ]);
  }
  let delData = 'smsg_del:' + id;
  if (channelKey && channelMsgId) {
    delData = 'smsg_del:' + id + ':' + channelKey + ':' + channelMsgId;
  }
  rows.push([{ text: '🗑 حذف پیام', callback_data: delData, style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function reviewInline(id, showNext, batchNumber) {
  // کارت بررسی: تأیید/رد + اطلاعات فرستنده + ویرایش/بن
  const rows = [
    [
      { text: '🟢 تأیید پیام', callback_data: 'approve:' + id, style: 'success' },
      { text: '🔴 رد پیام', callback_data: 'reject_menu:' + id, style: 'danger' },
    ],
    [
      { text: '👤 اطلاعات کامل ارسال‌کننده', callback_data: 'sender:' + id, style: 'primary' },
    ],
    [
      { text: 'ویرایش پیام', callback_data: 'edit_msg:' + id, style: 'primary' },
      { text: 'بن کاربر', callback_data: 'ban_msg:' + id, style: 'danger' },
    ],
  ];
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function reviewNextInline(batchNumber) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: '📥 دریافت Batch بعدی' + (batchNumber != null ? ' (' + batchNumber + ')' : ''),
          callback_data: 'review_next' + (batchNumber != null ? ':' + batchNumber : ''),
          style: 'success',
        },
      ],
    ],
  });
}

export function reviewDoneInline() {
  return sanitizeMarkup({
    inline_keyboard: [[{ text: '✅ صف خالی شد', callback_data: 'review_done', style: 'primary' }]],
  });
}

export function reviewTakenInline() {
  return sanitizeMarkup({
    inline_keyboard: [[{ text: '📥 ارسال شد', callback_data: 'review_taken', style: 'primary' }]],
  });
}

export function rejectReasonsInline(id) {
  const reasons = [
    'حاوی کلمات ناسزا',
    'هیت یا بی احترامی',
    'تکراری',
    'نامفهوم',
    'طولانی',
    'سیاسی',
    'عدم رعایت قوانین ارسال',
    'دارای کاراکتر های نامناسب',
  ];
  return sanitizeMarkup({
    inline_keyboard: [
      ...reasons.map((r) => [
        { text: btnText(r, 'دلیل'), callback_data: 'reject:' + id + ':' + r, style: 'danger' },
      ]),
      [{ text: 'سایر موارد (تایپ دلیل)', callback_data: 'reject_other:' + id, style: 'primary' }],
      [{ text: 'انصراف', callback_data: 'reject_cancel:' + id, style: 'primary' }],
    ],
  });
}

export function feedbackInline(id, userId) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'پاسخ', callback_data: 'fb_reply:' + id, style: 'success' },
        { text: 'بستن', callback_data: 'fb_close:' + id, style: 'danger' },
      ],
      [{ text: 'مشاهده کاربر', callback_data: 'fb_user:' + userId, style: 'primary' }],
    ],
  });
}

export function userOpenInline(userId) {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'مشاهده کاربر', callback_data: 'uv:' + userId, style: 'primary' }],
    ],
  });
}

/** takenMap: startHm -> adminId ; myStarts: Set ; ownerMode: مالک بتواند شیفت دیگران را لغو کند */

export function shiftModePickInline(channelKey) {
  const ck = String(channelKey || '');
  // فقط روزانه — دائمی حذف شد
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '📅 انتخاب شیفت این دوره', callback_data: 'shift_mode|daily|' + ck, style: 'primary' }],
      [{ text: 'انصراف', callback_data: 'shift_close', style: 'danger' }],
    ],
  });
}

export function shiftSlotsInline(channelKey, takenMap, myStarts, slotsOverride, ownerMode, slotCounts) {
  const slots = slotsOverride && slotsOverride.length ? slotsOverride : buildShiftSlots();
  const rows = [];
  const MAX_SLOT = 2;
  function bucket(hm) {
    const parts = String(hm || '0').split(':');
    const h = Number(parts[0]) || 0;
    return String(h).padStart(2, '0') + ':00';
  }
  const takenNorm = {};
  for (const [k, v] of Object.entries(takenMap || {})) {
    if (!k) continue;
    takenNorm[bucket(k)] = v;
  }
  const countNorm = {};
  for (const [k, v] of Object.entries(slotCounts || {})) {
    if (!k) continue;
    countNorm[bucket(k)] = Number(v) || 0;
  }
  // اگر slotCounts نبود از takenMap به‌عنوان حداقل ۱ نفر استفاده کن
  const myNorm = new Set();
  if (myStarts) {
    for (const x of myStarts) myNorm.add(bucket(x));
  }
  for (const s of slots) {
    const key = bucket(s.hourKey || s.start);
    const takenBy = takenNorm[key];
    let cnt = countNorm[key] != null ? countNorm[key] : (takenBy ? 1 : 0);
    const isMine = myNorm.has(key);
    const fullForOthers = cnt >= MAX_SLOT && !isMine;
    if (fullForOthers) {
      if (ownerMode) {
        rows.push([
          {
            text: btnText((s.label || s.hourKey || 'شیفت') + ' (پر ۲/۲ — لغو)', 'پر'),
            callback_data: 'shift_ocancel|' + channelKey + '|' + key,
            style: 'danger',
          },
        ]);
      } else {
        rows.push([
          {
            text: btnText((s.label || s.hourKey || 'شیفت') + ' (پر ۲/۲)', 'پر'),
            callback_data: 'shift_full|' + channelKey + '|' + key,
            style: 'danger',
          },
        ]);
      }
    } else if (takenBy && !isMine) {
      // ۱ نفر هست — نفر دوم می‌تواند بیاید
      if (ownerMode) {
        rows.push([
          {
            text: btnText((s.label || s.hourKey || 'شیفت') + ' (۱/۲ — لغو)', 'لغو'),
            callback_data: 'shift_ocancel|' + channelKey + '|' + key,
            style: 'danger',
          },
          {
            text: btnText('انتخاب ۲/۲', 'انتخاب'),
            callback_data: 'shift_pick|' + channelKey + '|' + String(s.start || '') + '|' + String(s.end || ''),
            style: 'success',
          },
        ]);
      } else {
        rows.push([
          {
            text: btnText((s.label || s.hourKey || 'شیفت') + ' (۱/۲)', 'شیفت'),
            callback_data: 'shift_pick|' + channelKey + '|' + String(s.start || '') + '|' + String(s.end || ''),
            style: 'success',
          },
        ]);
      }
    } else if (isMine) {
      rows.push([
        {
          text: btnText((s.label || s.hourKey || 'شیفت') + ' (شما — لغو)', 'لغو'),
          callback_data: 'shift_cancel|' + channelKey + '|' + key,
          style: 'danger',
        },
      ]);
    } else {
      rows.push([
        {
          text: btnText(s.label || s.hourKey || 'شیفت', 'شیفت'),
          callback_data: 'shift_pick|' + channelKey + '|' + String(s.start || '') + '|' + String(s.end || ''),
          style: 'success',
        },
      ]);
    }
  }
  if (ownerMode) {
    rows.push([
      {
        text: '🗑 لغو همه شیفت‌های این کانال (امروز)',
        callback_data: 'shift_oclear|' + channelKey,
        style: 'danger',
      },
    ]);
  }
  rows.push([{ text: 'بستن', callback_data: 'shift_close', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function adminListInline(admins, channelKey, page = 0, hasNext = false) {
  const rows = [];
  const ck = String(channelKey || '');
  const p = Math.max(0, Math.floor(Number(page) || 0));
  const list = Array.isArray(admins) ? admins.slice(0, 10) : [];
  for (const a of list) {
    const uid = Number(a.userId ?? a.user_id);
    if (!Number.isSafeInteger(uid) || uid <= 0) continue;
    const name = String(a.display || uid || 'کاربر').slice(0, 40);
    rows.push([
      { text: btnText(name, 'کاربر'), callback_data: 'uv:' + uid, style: 'primary' },
      { text: 'حذف', callback_data: 'adel:' + ck + ':' + uid + ':' + p, style: 'danger' },
    ]);
  }
  const nav = [];
  if (p > 0) nav.push({ text: '◀️ قبلی', callback_data: 'alist:' + ck + ':' + (p - 1), style: 'primary' });
  if (hasNext) nav.push({ text: 'بعدی ▶️', callback_data: 'alist:' + ck + ':' + (p + 1), style: 'primary' });
  if (nav.length) rows.push(nav);
  rows.push([
    { text: 'افزودن ادمین', callback_data: 'aadd:' + ck, style: 'success' },
    { text: 'حذف دسته‌جمعی', callback_data: 'abulkdel:' + ck, style: 'danger' },
  ]);
  rows.push([{ text: 'افزودن دسته‌جمعی', callback_data: 'abulk:' + ck, style: 'primary' }]);
  if (list.length) rows.push([{ text: '🗑 حذف همه ادمین‌های این کانال', callback_data: 'adel_all_ask:' + ck, style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}


export function announceTargetInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '👮 فقط ادمین‌ها', callback_data: 'ann_target:admins', style: 'primary' }],
      [{ text: '👥 کاربران عادی (ذخیره‌محور)', callback_data: 'ann_target:all', style: 'success' }],
      [{ text: '💬 انتقادات پیشنهادات ادمین‌ها', callback_data: 'ann_target:admin_fb', style: 'primary' }],
      [{ text: 'لغو', callback_data: 'ann_cancel', style: 'danger' }],
    ],
  });
}


/** انتخاب کانال برای لیست/لغو شیفت مالک */
export function ownerShiftListChannelInline() {
  const rows = [];
  for (const c of Object.values(DEFAULT_CHANNELS || {})) {
    rows.push([
      {
        text: String((c && c.title) || c.key || 'کانال'),
        callback_data: 'own_shift_list:' + String(c.key),
        style: 'primary',
      },
    ]);
  }
  rows.push([{ text: 'بستن', callback_data: 'shift_close', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

/** انتخاب کانال برای گزارش روزانه شیفت مالک */
export function ownerShiftChannelPickInline() {
  const rows = [];
  for (const c of Object.values(DEFAULT_CHANNELS || {})) {
    rows.push([
      {
        text: String((c && c.title) || c.key || 'کانال'),
        callback_data: 'own_day:' + String(c.key),
        style: 'primary',
      },
    ]);
  }
  rows.push([{ text: 'بستن', callback_data: 'shift_close', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

/** ناوبری روز برای گزارش شیفت یک کانال */
export function ownerShiftDayNavInline(channelKey, dateStr, canNext) {
  const ck = String(channelKey || '');
  const d = String(dateStr || '');
  const row = [
    { text: '◀️ روز قبلی', callback_data: 'own_daynav:' + ck + ':' + d + ':prev', style: 'primary' },
  ];
  if (canNext) {
    row.push({ text: 'روز بعدی ▶️', callback_data: 'own_daynav:' + ck + ':' + d + ':next', style: 'primary' });
  }
  return sanitizeMarkup({
    inline_keyboard: [
      row,
      [{ text: '🔄 امروز', callback_data: 'own_day:' + ck, style: 'success' }],
      [{ text: '📢 تغییر کانال', callback_data: 'own_day_menu', style: 'primary' }],
      [{ text: '📅 تخصیص / لغو', callback_data: 'own_shift_tools', style: 'primary' }],
      [{ text: 'بستن', callback_data: 'shift_close', style: 'danger' }],
    ],
  });
}


/** ناوبری روز برای ساب‌لیدر — فقط کانال خودش */
export function subLeaderShiftDayNavInline(channelKey, dateStr, canNext) {
  const ck = String(channelKey || '');
  const d = String(dateStr || '');
  const row = [
    { text: '◀️ روز قبلی', callback_data: 'sl_daynav:' + ck + ':' + d + ':prev', style: 'primary' },
  ];
  if (canNext) {
    row.push({ text: 'روز بعدی ▶️', callback_data: 'sl_daynav:' + ck + ':' + d + ':next', style: 'primary' });
  }
  return sanitizeMarkup({
    inline_keyboard: [
      row,
      [{ text: '🔄 امروز', callback_data: 'sl_day:' + ck, style: 'success' }],
      [{ text: '❌ لغو شیفت دوره فعلی', callback_data: 'sl_shift_cancel_menu:' + ck, style: 'danger' }],
      [{ text: 'بستن', callback_data: 'shift_close', style: 'danger' }],
    ],
  });
}

export function ownerShiftMenuInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '📅 تخصیص شیفت (این دوره)', callback_data: 'own_shift:daily', style: 'primary' }],
      [{ text: '📋 لیست و لغو شیفت‌ها', callback_data: 'own_shift_list', style: 'primary' }],
      [{ text: '🗑 لغو همه شیفت‌های دوره', callback_data: 'own_cancel_all', style: 'danger' }],
    ],
  });
}

/** متن دکمه را به String امن تلگرام تبدیل می‌کند */
function safeBtnLabel(v, maxLen) {
  maxLen = maxLen || 60;
  let s = v == null ? '' : String(v);
  // حذف کاراکترهای کنترل و صفرعرض که گاهی text را خراب می‌کنند
  s = s.replace(/[\u0000-\u001F\u200B-\u200F\u202A-\u202E\uFEFF]/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  if (!s) s = '—';
  if (s.length > maxLen) s = s.slice(0, maxLen - 1) + '…';
  return s;
}

/** دکمه‌های لغو — فقط ساعت (نام در متن پیام است) */
export function ownerCancelShiftsInline(shiftRows, channelKey) {
  const rows = [];
  const list = (shiftRows || []).slice(0, 40);
  let row = [];
  for (const s of list) {
    const id = Number(s && s.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    let start = String(s.startHm != null ? s.startHm : '').slice(0, 5);
    let end = String(s.endHm != null ? s.endHm : '').slice(0, 5);
    if (!/^\d{1,2}:\d{2}$/.test(start)) start = '??:??';
    if (!/^\d{1,2}:\d{2}$/.test(end)) end = '??:??';
    const label = String('❌ ' + start + '–' + end);
    row.push({
      text: label,
      callback_data: 'own_sc:' + String(id),
      style: 'danger',
    });
    if (row.length >= 2) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length) rows.push(row);
  const ck = channelKey ? String(channelKey) : '';
  const cancelAllData = ck ? 'own_cancel_all:' + ck : 'own_cancel_all';
  if (!rows.length) {
    return sanitizeMarkup({
      inline_keyboard: [[{ text: 'بستن', callback_data: 'shift_close', style: 'primary' }]],
    });
  }
  rows.push([
    { text: 'لغو همه این کانال', callback_data: cancelAllData, style: 'danger' },
    { text: 'بستن', callback_data: 'shift_close', style: 'primary' },
  ]);
  rows.push([{ text: '◀️ انتخاب کانال', callback_data: 'own_shift_list', style: 'primary' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function announceProgressInline(done) {
  if (done) {
    return { inline_keyboard: [[{ text: '✅ تمام شد', callback_data: 'ann_noop', style: 'success' }]] };
  }
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '▶️ ادامه ارسال', callback_data: 'ann_continue', style: 'success' }],
      [{ text: '⏹ توقف', callback_data: 'ann_stop', style: 'danger' }],
    ],
  });
}

export function subLeaderPickChannelInline() {
  const rows = [];
  for (const c of Object.values(DEFAULT_CHANNELS)) {
    rows.push([{ text: '📢 ' + c.title, callback_data: 'sl_setch:' + c.key, style: 'primary' }]);
  }
  rows.push([{ text: 'لغو', callback_data: 'sl_cancel', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function subLeaderListInline(items) {
  const rows = [];
  for (const it of items || []) {
    const title =
      (DEFAULT_CHANNELS[it.channelKey] && DEFAULT_CHANNELS[it.channelKey].title) || it.channelKey;
    const st = it.status === 'active' ? '🟢' : '🔴';
    rows.push([
      {
        text: btnText(st + ' ' + (it.display != null && it.display !== '' ? it.display : it.userId) + ' | ' + title, 'ساب‌لیدر'),
        callback_data: 'sl_view:' + it.userId,
        style: 'primary',
      },
    ]);
  }
  if (!rows.length) {
    rows.push([{ text: 'لیست خالی', callback_data: 'sl_noop', style: 'primary' }]);
  }
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function subLeaderManageInline(userId) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '🔄 تغییر کانال', callback_data: 'sl_ch:' + userId, style: 'primary' },
        { text: '🚫 غیرفعال', callback_data: 'sl_off:' + userId, style: 'danger' },
      ],
    ],
  });
}

export function subLeaderAnnounceConfirmInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '✅ ارسال', callback_data: 'sl_ann_yes', style: 'success' },
        { text: '❌ لغو', callback_data: 'sl_ann_no', style: 'danger' },
      ],
    ],
  });
}

/**
 * لیست ادمین ساب‌لیدر با دکمه حذف.
 * روی دکمه‌ها فقط شناسه عددی امن می‌آید (نه اسم خام) تا خطای
 * "text must be of type String" از اسم‌های خراب/یونیکد پیش نیاید.
 * خروجی: { markup, skipped[] } — skipped = ادمین‌هایی که دکمه نشدند.
 */
export function subLeaderAdminsInline(admins, channelKey) {
  const rows = [];
  const skipped = [];
  const ch = channelKey != null ? String(channelKey) : '';
  for (const a of admins || []) {
    const uid = a && (a.userId != null ? a.userId : a.user_id);
    const uidNum = Number(uid);
    const fullName = a
      ? String(a.display != null && a.display !== '' ? a.display : uid != null ? uid : 'کاربر')
      : 'کاربر';
    // فقط اگر userId عددی معتبر باشد دکمه ساخته می‌شود
    if (!uidNum || !Number.isFinite(uidNum)) {
      skipped.push({ userId: uid, display: fullName, reason: 'userId نامعتبر' });
      continue;
    }
    // برچسب دکمه: فقط عدد — همیشه String امن
    const label = btnText(String(uidNum), String(uidNum));
    rows.push([
      { text: label, callback_data: 'sl_ainfo:' + uidNum, style: 'primary' },
      {
        text: btnText('حذف', 'حذف'),
        callback_data: 'sl_adel:' + ch + ':' + uidNum,
        style: 'danger',
      },
    ]);
  }
  if (!rows.length) {
    rows.push([{ text: btnText('ادمینی نیست', '—'), callback_data: 'sl_noop', style: 'primary' }]);
  }
    rows.push([
    {
      text: btnText('➕ افزودن ادمین', 'افزودن'),
      callback_data: 'sl_aadd:' + String(ch || channelKey || ''),
      style: 'success',
    },
  ]);
return { markup: sanitizeMarkup({ inline_keyboard: rows }), skipped: skipped };
}

export function flushChannelPickInline() {
  // انتخاب کانال برای سوراخ پیام
  const rows = [];
  for (const c of Object.values(DEFAULT_CHANNELS)) {
    rows.push([
      {
        text: '📢 ' + c.title,
        callback_data: 'flush_ch:' + c.key,
        style: 'primary',
      },
    ]);
  }
  rows.push([{ text: 'لغو', callback_data: 'flush_cancel', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function flushProgressInline(finished, hasSkipped) {
  const rows = [];
  if (!finished) {
    rows.push([
      { text: '▶️ دسته بعدی سوراخ', callback_data: 'flush_next', style: 'success' },
      { text: '⏹ توقف', callback_data: 'flush_stop', style: 'danger' },
    ]);
  } else {
    rows.push([{ text: '✅ تمام', callback_data: 'flush_noop', style: 'success' }]);
  }
  if (hasSkipped) {
    rows.push([
      {
        text: '👁 مشاهده ردشده‌های این انتشار',
        callback_data: 'flush_view_skip',
        style: 'primary',
      },
    ]);
  }
  return sanitizeMarkup({ inline_keyboard: rows });
}

export function flushConfirmInline(channelKey) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: '✅ بله، منتشر کن',
          callback_data: 'flush_go:' + channelKey,
          style: 'success',
        },
        { text: 'لغو', callback_data: 'flush_cancel', style: 'danger' },
      ],
    ],
  });
}

export function purgeUserConfirmInline(targetId, count) {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: '🗑 پاک کردن ۱۵تای اول (' + count + ' pending)',
          callback_data: 'purge_user_go:' + targetId,
          style: 'danger',
        },
      ],
      [{ text: 'لغو', callback_data: 'purge_user_cancel', style: 'primary' }],
    ],
  });
}

export function purgeUserProgressInline(targetId, finished) {
  if (finished) {
    return sanitizeMarkup({
      inline_keyboard: [[{ text: '✅ تمام', callback_data: 'purge_user_cancel', style: 'success' }]],
    });
  }
  return sanitizeMarkup({
    inline_keyboard: [
      [
        {
          text: '▶️ پاک کردن ۱۵تای بعدی',
          callback_data: 'purge_user_go:' + targetId,
          style: 'danger',
        },
        { text: '⏹ توقف', callback_data: 'purge_user_cancel', style: 'primary' },
      ],
    ],
  });
}

/** کانال‌هایی که همین الان شیفت فعال دارند */
export function activeShiftChannelsInline(channels) {
  const rows = [];
  for (const c of channels || []) {
    rows.push([
      {
        text: String('📌 ' + (c.title || c.key || '')),
        callback_data: 'callout:' + String(c.key || ''),
        style: 'success',
      },
    ]);
  }
  rows.push([{ text: 'انصراف', callback_data: 'callout_cancel', style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}


/** دکمه‌های زیر نتیجه جستجوی کاربر */
export function userSearchActionsInline(targetId) {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '🚫 بن کاربر', callback_data: 'ban_uid:' + String(targetId), style: 'danger' }],
      [{ text: '◀️ بازگشت', callback_data: 'nav:search', style: 'danger' }],
    ],
  });
}

/** دکمه‌های زیر نتیجه جستجوی پیام */
export function msgSearchActionsInline(msgId, status, channelKey, channelMsgId) {
  const st = String(status || '');
  const rows = [];
  if (st === 'pending') {
    rows.push([
      { text: '✅ تأیید', callback_data: 'search_approve:' + msgId, style: 'success' },
      { text: '❌ رد', callback_data: 'reject_direct:' + msgId, style: 'danger' },
    ]);
  } else if (st === 'rejected') {
    rows.push([
      { text: '✅ تأیید مجدد', callback_data: 'search_approve:' + msgId, style: 'success' },
    ]);
  } else if (st === 'approved') {
    rows.push([
      { text: '❌ رد', callback_data: 'reject_direct:' + msgId, style: 'danger' },
    ]);
  }
  let delData = 'smsg_del:' + msgId;
  if (channelKey && channelMsgId) {
    delData = 'smsg_del:' + msgId + ':' + channelKey + ':' + channelMsgId;
  }
  rows.push([{ text: '🗑 حذف پیام', callback_data: delData, style: 'danger' }]);
  return sanitizeMarkup({ inline_keyboard: rows });
}

/** دکمه پاسخ ادمین روی اطلاعیه انتقادات */
export function adminFbReplyInline() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: '💬 ارسال پاسخ', callback_data: 'admin_fb_reply', style: 'primary' }],
    ],
  });
}
