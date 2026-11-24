import assert from 'node:assert/strict';

const MAX = 2;

function countUniqueAdmins(shifts, startHm, endHm, excludeAdminId) {
  const seen = {};
  for (const s of shifts) {
    if (s.status !== 'active') continue;
    // simple hour equality for test
    if (String(s.startHm) !== String(startHm)) continue;
    const aid = Number(s.adminId);
    if (excludeAdminId != null && aid === Number(excludeAdminId)) continue;
    seen[aid] = 1;
  }
  return Object.keys(seen).length;
}

function isFull(shifts, start, end, forAdmin) {
  return countUniqueAdmins(shifts, start, end, forAdmin) >= MAX;
}

const shifts = [
  { adminId: 1, startHm: '13:00', endHm: '14:00', status: 'active' },
  { adminId: 2, startHm: '13:00', endHm: '14:00', status: 'active' },
];
assert.equal(isFull(shifts, '13:00', '14:00', 3), true);
assert.equal(isFull(shifts, '13:00', '14:00', 1), false); // already in
assert.equal(isFull([{ adminId: 1, startHm: '13:00', endHm: '14:00', status: 'active' }], '13:00', '14:00', 2), false);

// reserve winner logic
function reserveResult(rowAfterUpdate, rid) {
  if (String(rowAfterUpdate.status) !== 'publishing') return { ok: false, code: 'not_pending' };
  const holder = Number(rowAfterUpdate.reviewedBy) || 0;
  if (holder !== Number(rid)) return { ok: false, code: 'other_holder', holder };
  return { ok: true };
}
assert.equal(reserveResult({ status: 'publishing', reviewedBy: 10 }, 10).ok, true);
assert.equal(reserveResult({ status: 'publishing', reviewedBy: 11 }, 10).ok, false);
assert.equal(reserveResult({ status: 'publishing', reviewedBy: null }, 10).ok, false);
assert.equal(reserveResult({ status: 'approved', reviewedBy: 10 }, 10).ok, false);

// alreadyPosted always before send
function shouldSend(alreadyPosted) {
  return !alreadyPosted;
}
assert.equal(shouldSend(true), false);
assert.equal(shouldSend(false), true);

console.log('concurrency_publish: all passed');
