import { settingSet, settingGet } from 'lib/dbutil';

/**
 * فعال‌سازی کمپین مخفی:
 * کانال: https://t.me/+KqZR9i6KxKczYjU8  (-1005783218598)
 * منطق: اگر کمپین عادی فعال باشد ۵/۵؛ اگر نباشد همه به این کمپین.
 * target اختیاری (پیش‌فرض ۵۰۰)
 */
export default async function activate_shadow_kqzr(req) {
  let target = 500;
  try {
    if (req && req.target != null) target = Number(req.target) || 500;
  } catch (_e) {}

  const chatId = -1005783218598;
  const inviteLink = 'https://t.me/+KqZR9i6KxKczYjU8';
  const id = 'shadow_priv_KqZR_' + Date.now();

  const state = {
    active: true,
    hidden: true,
    notifyOnly: [8434360251],
    currentIndex: 0,
    items: [
      {
        id: id,
        baseId: 'shadow_priv_KqZR',
        active: true,
        hidden: true,
        confirmedCount: 0,
        targetCount: target,
        channels: [
          {
            chatId: chatId,
            title: null,
            username: null,
            inviteLink: inviteLink,
            startMembers: 0,
          },
        ],
      },
    ],
  };

  await settingSet('force_join_shadow_queue', JSON.stringify(state));

  const raw = await settingGet('force_join_shadow_queue', '');
  const pubRaw = await settingGet('force_join_active', '');
  let pubActive = false;
  let pubTitle = null;
  try {
    const o = pubRaw ? JSON.parse(pubRaw) : null;
    pubActive = !!(o && o.active);
    if (o) pubTitle = o.title || (o.channels && o.channels[0] && o.channels[0].title) || null;
  } catch (_e) {}

  return {
    ok: true,
    shadowId: id,
    chatId: chatId,
    inviteLink: inviteLink,
    target: target,
    publicActive: pubActive,
    publicTitle: pubTitle,
    ratio: pubActive
      ? '5 public / 5 shadow'
      : 'همه کاربران → shadow (کمپین عادی غیرفعال)',
    saved: raw ? JSON.parse(raw) : null,
  };
}
