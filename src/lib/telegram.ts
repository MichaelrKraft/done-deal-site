const TELEGRAM_TIMEOUT_MS = 5_000;

/**
 * Sends an HTML-formatted Telegram message to the owner chat. Never throws:
 * a notification failure must not change the HTTP result of the caller.
 * Logs only the tag and status, never the message text (it contains PII).
 * Callers must escape user-supplied values with escapeHtml before building `text`.
 */
export async function sendTelegramNotification(tag: string, text: string): Promise<void> {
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
    if (!res.ok) console.error(`[${tag}] Telegram notification non-OK:`, res.status);
  } catch (err) {
    console.error(`[${tag}] Telegram notification failed:`, err instanceof Error ? err.name : 'unknown');
  }
}
