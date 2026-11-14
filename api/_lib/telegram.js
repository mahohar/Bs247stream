// Direct Telegram Bot API call — no Base44 integration, no credits.
export async function tgApi(token, method, payload) {
  if (!token) throw new Error(`Telegram ${method}: bot token missing`);
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => null);
  if (!data || !data.ok) {
    throw new Error(`Telegram ${method}: ${(data && data.description) || "error"}`);
  }
  return data.result;
}