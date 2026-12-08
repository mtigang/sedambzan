import { getFbGateCampaign, saveFbGateCampaign } from 'lib/dbutil';

export default async function activate_fb_gate() {
  const camp = {
    active: true,
    target: 200,
    filled: 0,
    oneShot: true,
  };
  // اگر قبلاً پر شده و oneShot تموم شده، دوباره از صفر شروع نکن مگر filled < target
  try {
    const cur = await getFbGateCampaign();
    if (cur && cur.oneShot && !cur.active && cur.filled >= cur.target) {
      return { ok: false, error: 'campaign_already_finished', cur };
    }
    // اگر فعال با filled است حفظ کن
    if (cur && cur.active && cur.filled > 0) {
      return { ok: true, kept: cur };
    }
  } catch (_e) {}
  await saveFbGateCampaign(camp);
  return { ok: true, camp };
}
