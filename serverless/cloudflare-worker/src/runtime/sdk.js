/**
 * Compatibility shim for Telegram Serverless `sdk` imports.
 * Provides request-scoped `api` and `db`.
 */
import { getContext } from './context.js';
import { InputFile } from './telegram.js';

function lazy(name) {
  return new Proxy(function () {}, {
    apply(_t, _this, args) {
      const ctx = getContext();
      const target = ctx[name];
      if (typeof target === 'function') return target(...args);
      throw new Error(name + ' is not a function');
    },
    get(_t, prop) {
      const ctx = getContext();
      const target = ctx[name];
      const val = target && target[prop];
      if (typeof val === 'function') return val.bind(target);
      return val;
    },
  });
}

export const api = lazy('api');
export const db = lazy('db');
export { InputFile };
export default { api, db, InputFile };
