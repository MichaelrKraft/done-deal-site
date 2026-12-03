const TELEGRAM_TIMEOUT_MS = 10_000;

/**
 * Sends an HTML-formatted message to the ops Telegram chat. Never throws: a failed or
 * rejected send is logged with the route tag and HTTP status only (the text holds PII).
 * Escape every user-supplied value with `escapeHtml` first, or Telegram rejects the message.
 */
export async function sendTelegramNotification(text: string, tag: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
    if (!res.ok) console.error(`[${tag}] Telegram notification failed: HTTP ${res.status}`);
  } catch (err) {
    console.error(`[${tag}] Telegram notification failed:`, err instanceof Error ? err.name : 'unknown');
  }
}
