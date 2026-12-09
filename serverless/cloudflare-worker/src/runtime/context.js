/** Request-scoped context for Worker handlers */
let current = null;

export function runWithContext(ctx, fn) {
  const prev = current;
  current = ctx;
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      current = prev;
    });
}

export function getContext() {
  if (!current) throw new Error('No request context');
  return current;
}

export function tryGetContext() {
  return current;
}
