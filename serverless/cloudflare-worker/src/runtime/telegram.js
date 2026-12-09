/** Telegram Bot API client */
export function createTelegramApi(token) {
  if (!token) throw new Error('BOT_TOKEN missing');

  async function call(method, body, isForm = false) {
    const url = 'https://api.telegram.org/bot' + token + '/' + method;
    let res;
    if (isForm) {
      res = await fetch(url, { method: 'POST', body });
    } else {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
    }
    const data = await res.json();
    if (!data.ok) {
      const err = new Error(data.description || method + ' failed');
      err.code = data.error_code;
      err.response = data;
      throw err;
    }
    return data.result;
  }

  const api = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'call') return call;
        if (typeof prop !== 'string') return undefined;
        return (body) => call(prop, body);
      },
    }
  );
  return api;
}

export class InputFile {
  constructor(data, filename) {
    this.data = data;
    this.filename = filename || 'file.bin';
  }
}
