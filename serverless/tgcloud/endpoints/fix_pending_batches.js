import { clearReviewBatch, createReviewBatch } from 'lib/dbutil';
import { OWNER_IDS } from 'lib/config';
import { db } from 'sdk';
import { settings } from 'schema';
import { eq } from 'sdk/db';

export default async function fix_pending_batches() {
  const out = [];
  for (const oid of OWNER_IDS || []) {
    const id = Number(oid);
    try {
      await clearReviewBatch(id);
      try {
        await db.delete(settings).where(eq(settings.key, 'review_batch_lock:' + id)).run();
      } catch (_e) {}
      const res = await createReviewBatch(id);
      out.push({
        id: id,
        status: res.status,
        n: res.messages ? res.messages.length : 0,
      });
      await clearReviewBatch(id);
    } catch (e) {
      out.push({ id: id, err: String((e && e.message) || e).slice(0, 120) });
    }
  }
  return { ok: true, out };
}
