// Best-effort owner notification. Never throws: a Telegram outage must not fail a request
// whose data is already saved. `text` is sent with parse_mode HTML, so escape user input first.
export async function sendTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('[telegram] send failed, status', res.status);
  } catch (err) {
    console.error('[telegram] send failed:', err instanceof Error ? err.name : 'unknown');
  }
}
