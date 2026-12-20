/**
 * Minimal Telegram Bot API client for Cloudflare Workers.
 * The bot token is read only from the Worker secret binding.
 */

export async function telegramApi(env, method, payload = {}) {
  const token = env?.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing Worker secret: TELEGRAM_BOT_TOKEN");
  if (!/^[a-zA-Z][a-zA-Z0-9]+$/.test(method)) {
    throw new TypeError("Invalid Telegram API method");
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Telegram API returned non-JSON response (${response.status})`);
  }

  if (!response.ok || data?.ok !== true) {
    const description = String(data?.description || response.statusText || "Telegram API error");
    throw new Error(`Telegram API ${method} failed: ${description.slice(0, 300)}`);
  }
  return data.result;
}
