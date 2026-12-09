/**
 * Re-export drizzle operators so `import { eq } from 'sdk/db'` works.
 * Also export table helpers for any residual schema that still uses them.
 */
export {
  eq,
  ne,
  gt,
  gte,
  lt,
  lte,
  and,
  or,
  not,
  isNull,
  isNotNull,
  inArray,
  notInArray,
  like,
  sql,
  desc,
  asc,
  count,
  avg,
  sum,
  min,
  max,
} from 'drizzle-orm';

// Legacy aliases used by tgcloud schema style — not needed if schema uses drizzle
export function table() {
  throw new Error('Use drizzle sqliteTable in schema.js');
}
export function integer() {
  throw new Error('Use drizzle integer');
}
export function text() {
  throw new Error('Use drizzle text');
}
export function index() {
  throw new Error('Use drizzle index');
}
