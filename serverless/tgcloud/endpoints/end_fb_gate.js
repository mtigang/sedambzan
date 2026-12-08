import { saveFbGateCampaign, getFbGateCampaign } from 'lib/dbutil';

export default async function end_fb_gate() {
  const before = await getFbGateCampaign();
  await saveFbGateCampaign({
    active: false,
    target: before && before.target ? before.target : 200,
    filled: before && before.filled != null ? before.filled : 0,
    oneShot: true,
    endedAt: Date.now(),
  });
  const after = await getFbGateCampaign();
  return { ok: true, before, after };
}
