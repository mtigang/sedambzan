import { buildChannelPerfFromRows, SL_STATS_WINDOW } from '../serverless/lib/subleader_stats.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assert failed');
}

const now = Date.UTC(2026, 11, 18, 12, 0, 0);
const rows = [
  { id: 1, status: 'pending', reviewedBy: null, submittedAt: now - 1000, reviewedAt: null },
  { id: 2, status: 'approved', reviewedBy: 100, submittedAt: now - 60000, reviewedAt: now - 30000 },
  { id: 3, status: 'rejected', reviewedBy: 100, submittedAt: now - 120000, reviewedAt: now - 100000 },
  { id: 4, status: 'approved', reviewedBy: 200, submittedAt: now - 86400000 * 10, reviewedAt: now - 86400000 * 10 + 5000 },
  { id: 5, status: 'approved', reviewedBy: 100, submittedAt: now - 5000, reviewedAt: now - 1000 },
];

const perf = buildChannelPerfFromRows(rows, now);
assert(perf.pending === 1, 'pending');
assert(perf.approved === 3, 'approved');
assert(perf.rejected === 1, 'rejected');
assert(perf.reviewed === 4, 'reviewed');
assert(perf.windowSize === SL_STATS_WINDOW, 'window');
const a100 = perf.admins.find((a) => a.adminId === 100);
assert(a100 && a100.reviewed === 3, 'admin100 reviewed');
assert(a100.approved === 2 && a100.rejected === 1, 'admin100 split');
assert(a100.avgReviewMs != null && a100.avgReviewMs > 0, 'avg duration');
assert(a100.approvalRate === 66.7 || a100.approvalRate === 66.6, 'rate ' + a100.approvalRate);

// isolation: empty
const empty = buildChannelPerfFromRows([], now);
assert(empty.pending === 0 && empty.admins.length === 0, 'empty');

console.log('OK subleader_stats_test');
