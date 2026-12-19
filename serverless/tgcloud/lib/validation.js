import { CHANNEL_PREFIXES } from 'lib/config';

function utf16Len(str) {
  let n = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    n += c >= 0xd800 && c <= 0xdbff ? 2 : 1;
    if (c >= 0xd800 && c <= 0xdbff) i++;
  }
  return n;
}

function isFullyBold(text, entities) {
  if (!text || !entities || !entities.length) return false;
  const total = utf16Len(text);
  const bold = entities
    .filter((e) => e.type === 'bold')
    .map((e) => [e.offset, e.offset + e.length])
    .sort((a, b) => a[0] - b[0]);
  if (!bold.length) return false;
  let covered = 0;
  for (const [s, e] of bold) {
    if (s > covered) return false;
    covered = Math.max(covered, e);
  }
  return covered >= total;
}

function hasLink(entities, text) {
  if (entities && entities.some((e) => e.type === 'url' || e.type === 'text_link')) return true;
  const t = String(text || '');
  if (/https?:\/\//i.test(t)) return true;
  if (/\btg:\/\//i.test(t)) return true;
  if (/(?:^|[\s(])(?:t\.me|telegram\.me)\//i.test(t)) return true;
  if (/(?:^|[\s(])www\./i.test(t)) return true;
  // دامنه ساده example.com (بدون فاصله قبل از نقطه)
  if (/(?:^|[\s(])[a-z0-9][-a-z0-9]*\.(?:com|ir|org|net|me|io|app|dev)\b/i.test(t)) return true;
  return false;
}

function hasEmoji(text) {
  if (!text) return false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const c2 = text.charCodeAt(i + 1);
      if (c2 >= 0xdc00 && c2 <= 0xdfff) {
        const cp = ((c - 0xd800) << 10) + (c2 - 0xdc00) + 0x10000;
        if (
          (cp >= 0x1f300 && cp <= 0x1faff) ||
          (cp >= 0x1f600 && cp <= 0x1f64f) ||
          (cp >= 0x1f900 && cp <= 0x1f9ff) ||
          (cp >= 0x1f1e0 && cp <= 0x1f1ff) || // پرچم
          (cp >= 0x1fa00 && cp <= 0x1faff) ||
          (cp >= 0x1f680 && cp <= 0x1f6ff) ||
          cp === 0x2b50 || // ⭐
          cp === 0x23f0 // ⏰
        ) {
          return true;
        }
        i++;
      }
    }
  }
  if (/[\u2600-\u27BF\u2300-\u23FF\u2B50\u3030\u303D]/.test(text)) return true;
  return false;
}

/**
 * نرمال‌سازی برای تشخیص پیشوند:
 * - حذف کاراکترهای نامرئی / RTL / LTR / BOM
 * - یکسان‌سازی ی/ک عربی و فارسی
 * - یکسان‌سازی فاصله‌ها
 */
export function normalizeForPrefix(text) {
  let t = String(text || '');
  // BOM, zero-width, directional marks, soft hyphen
  t = t.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u00AD]/g, '');
  // انواع فاصله → space معمولی
  t = t.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ');
  // ی عربی → ی فارسی ، ك عربی → ک فارسی
  t = t.replace(/\u064A/g, '\u06CC').replace(/\u0643/g, '\u06A9');
  // فاصله‌های تکراری
  t = t.replace(/[ \t]+/g, ' ');
  return t.trim();
}

/** بدنه پیام بعد از پیشوند تا قبل از نقطه پایانی — برای تشخیص تکراری */
export function normalizeBody(text) {
  let t = normalizeForPrefix(text);
  for (const { prefix } of CHANNEL_PREFIXES) {
    const p = normalizeForPrefix(prefix);
    if (t.startsWith(p)) {
      t = t.slice(p.length);
      break;
    }
  }
  t = t.replace(/\s*\.\s*$/, '').replace(/\s+/g, ' ').trim();
  return t;
}

/**
 * کلید تکراری سخت‌گیرانه:
 * فقط متن بین «پیشوند کانال» و «نقطه پایانی»
 */
export function exactBodyKey(text) {
  let t = normalizeForPrefix(String(text || ''));
  t = t.replace(/<\/?b>/gi, '');
  t = t.replace(/\*\*/g, '');
  // tatweel و نامرئی‌ها
  t = t.replace(/[\u0640\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u00AD\u061C]/g, '');
  // همزه/الف‌های متنوع
  t = t.replace(/[آأإٱ]/g, 'ا');
  t = t.replace(/ة/g, 'ه');
  t = t.replace(/ؤ/g, 'و');
  t = t.replace(/ئ/g, 'ی');
  // ارقام فارسی/عربی → لاتین
  t = t.replace(/[۰-۹]/g, function (d) {
    return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  });
  t = t.replace(/[٠-٩]/g, function (d) {
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  });
  for (const { prefix } of CHANNEL_PREFIXES) {
    const p = normalizeForPrefix(prefix);
    if (t.startsWith(p)) {
      t = t.slice(p.length);
      break;
    }
  }
  t = t.replace(/[\s.。．｡،,;؛!！؟?…‥:：]+$/g, '').trim();
  t = t.replace(/^\s+/, '');
  t = t.replace(/\s+/g, ' ');
  // حذف فاصله‌های اطراف علائم میانی تکراری
  t = t.replace(/\s{2,}/g, ' ').trim();
  return t;
}

/** هش پایدار برای ایندکس settings (کلید کوتاه و بدون یونیکد مشکل‌ساز) */
export function bodyKeyHash(bodyKey) {
  const s = String(bodyKey || '');
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
  }
  // دومین هش برای برخورد کمتر
  let h2 = 0;
  for (let i = 0; i < s.length; i++) {
    h2 = (h2 * 31 + s.charCodeAt(i)) >>> 0;
  }
  return (h >>> 0).toString(36) + '_' + h2.toString(36) + '_' + s.length;
}

export function bodyIndexSettingKey(channelKey, bodyKey) {
  return 'bkey:' + String(channelKey || '') + ':' + bodyKeyHash(bodyKey);
}

export function detectChannel(text) {
  const t = normalizeForPrefix(text);
  if (!t) return null;
  // طولانی‌ترین پیشوند اول تا «این کاربر» بر «این» نچسبد
  const list = (CHANNEL_PREFIXES || []).slice().sort(function (a, b) {
    return String(b.prefix || '').length - String(a.prefix || '').length;
  });
  for (const { key, prefix } of list) {
    const p = normalizeForPrefix(prefix);
    if (!p) continue;
    if (t.startsWith(p)) {
      const next = t.charAt(p.length);
      // فقط فاصله، نقطه، ویرگول یا پایان — نه چسبیده مثل «صدام بزنم»
      if (!next || next === ' ' || next === '.' || next === '،' || next === ',' || next === '‌') {
        return { key, prefix };
      }
    }
  }
  return null;
}

const MAX_MSG_LEN = 4096;

export function validateAndFix(message) {
  // text یا caption
  let raw = message.text || message.caption || '';
  let text = normalizeForPrefix(raw);
  const entities = message.entities || message.caption_entities || [];
  if (text.length > MAX_MSG_LEN) {
    return { ok: false, error: 'متن پیام خیلی طولانی است (حداکثر ۴۰۹۶ کاراکتر).' };
  }

  // نرمال‌سازی املای رایج برای تشخیص کانال‌های جدید
  let soft = text
    .replace(/ارزو\s*میکنم/g, 'آرزو میکنم')
    .replace(/آرزومیکنم/g, 'آرزو میکنم')
    .replace(/آرزو\s+می‌کنم/g, 'آرزو میکنم')
    .replace(/آرزو\s+ميکنم/g, 'آرزو میکنم')
    .replace(/آرزو\s*رو(?=\s|$)/g, 'آرزو');
  // اگر پیشوند استاندارد نبود ولی نیت کانال مشخص است، پیشوند را اضافه کن
  if (!detectChannel(soft)) {
    const s = soft.trim();
    if (/^(آرزو|ارزو)(\s*رو)?(?=\s|$)/.test(s) && !s.startsWith('آرزو میکنم')) {
      soft =
        'آرزو میکنم ' +
        s.replace(/^(آرزو|ارزو)(\s*رو)?\s*/, '').trim();
    }
  }
  text = normalizeForPrefix(soft);

  const ch = detectChannel(text);
  if (!ch) {
    const softTrim = String(soft || text || '').trim();
    let extra = '';
    if (/^امروز/.test(softTrim) || /امروز/.test(softTrim)) {
      extra =
        '\n\nراهنمای کانال امروز:\n' +
        'قالب: امروز [متن اول] کاملا [متن دوم]\n' +
        'مثال: امروز میدیم کاملا خواب‌آلود\n' +
        'متن اول و دوم می‌توانند متفاوت باشند.';
    } else if (/^آرزو|^ارزو/.test(softTrim)) {
      extra =
        '\n\nراهنمای آرزو میکنم:\n' +
        'قالب: آرزو میکنم [متن] .\n' +
        'مثال: آرزو میکنم برگرده .';
    }
    return {
      ok: false,
      error:
        '🚫 پیام باید با یکی از این‌ها شروع شود:\n' +
        '● صدام بزن\n● این کاربر\n● تو زندگی بعدی\n● من فکر میکردم\n● کاش\n● دلم میخواد\n● امروز\n● آرزو میکنم' +
        extra,
    };
  }
  if (hasLink(entities, text)) {
    return { ok: false, error: '🚫 لینک در پیام مجاز نیست.' };
  }
  if (hasEmoji(text)) {
    return { ok: false, error: '🚫 ایموجی در پیام مجاز نیست.' };
  }

  // کلمات ناسزا — تطبیق کلمه‌ای (نه زیررشته؛ «کسی»/«کسب» رد نشوند)
  const BAD_WORDS = ['کیرم', 'گاییدم', 'جنده', 'کیر', 'کص', 'کس'];
  const lowerCheck = text.replace(/ك/g, 'ک').replace(/ي/g, 'ی');
  function isArabicLetter(ch) {
    if (!ch) return false;
    const c = ch.charCodeAt(0);
    return c >= 0x0600 && c <= 0x06ff;
  }
  function hasBadWord(hay, word) {
    let from = 0;
    while (from <= hay.length) {
      const i = hay.indexOf(word, from);
      if (i < 0) return false;
      const before = i === 0 ? '' : hay.charAt(i - 1);
      const after = i + word.length >= hay.length ? '' : hay.charAt(i + word.length);
      if (!isArabicLetter(before) && !isArabicLetter(after)) return true;
      from = i + 1;
    }
    return false;
  }
  for (const w of BAD_WORDS) {
    if (hasBadWord(lowerCheck, w)) {
      return { ok: false, error: 'پیام شما شامل کلمات ناسزا می باشد' };
    }
  }

  const pNorm = normalizeForPrefix(ch.prefix);
  let body = text.slice(pNorm.length).replace(/^\s+/, '').trim();
  // حذف نقطهٔ انتهایی برای ساخت قالب
  body = body.replace(/\s*[.]\s*$/, '').replace(/\s+$/, '').trim();

  let content;
  if (ch.key === 'arezu') {
    // قالب: آرزو میکنم {متن} .
    body = body
      .replace(/^رو\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    // اگر کاربر کل قالب را نوشته: آرزو میکنم X .
    content = 'آرزو میکنم ' + body + ' .';
  } else if (ch.key === 'emrooz') {
    // قالب: امروز {متن۱} کاملا {متن۲} — دو بخش می‌توانند متفاوت باشند
    const m = body.match(/^(.+?)\s+کاملا\s+(.+)$/);
    let left = '';
    let right = '';
    if (m) {
      left = m[1].replace(/\s+/g, ' ').trim();
      right = m[2].replace(/\s+/g, ' ').trim().replace(/\s*[.]\s*$/, '').trim();
    }
    if (!left || !right) {
      return {
        ok: false,
        error:
          '🚫 قالب کانال «امروز» ناقص است.\n\n' +
          'قالب درست:\nامروز [متن اول] کاملا [متن دوم]\n\n' +
          'مثال:\nامروز میدیم کاملا خواب‌آلود\n\n' +
          'نکته: متن اول و دوم می‌توانند متفاوت باشند.',
      };
    }
    content = 'امروز ' + left + ' کاملا ' + right;
  } else {
    // قالب عمومی قبلی: پیشوند + بدنه + « .»
    text = text.replace(/\s*[.]\s*$/, '').replace(/\s+$/, '') + ' .';
    const rest = text.slice(pNorm.length).replace(/^\s+/, ' ');
    content = ch.prefix + (rest.startsWith(' ') || rest.startsWith('.') ? rest : ' ' + rest);
  }

  const wasBold = isFullyBold(raw, entities);
  return {
    ok: true,
    channelKey: ch.key,
    content: content.trim(),
    autoFixed: !wasBold || content.trim() !== normalizeForPrefix(raw),
  };
}
