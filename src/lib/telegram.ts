// Best-effort Telegram notification (HTML parse mode). Never throws: a notification
// failure must not fail the request that triggered it.

const TELEGRAM_TIMEOUT_MS = 5_000;

export async function sendTelegramNotification(text: string): Promise<void> {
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
    if (!res.ok) console.error('[telegram] non-OK status:', res.status);
  } catch (err) {
    // Log the error name only: the request URL contains the bot token.
    console.error('[telegram] send failed:', err instanceof Error ? err.name : 'unknown');
  }
}
