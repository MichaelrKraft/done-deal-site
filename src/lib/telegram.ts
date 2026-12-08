/**
 * Sends an HTML-formatted Telegram message to the owner chat. Never throws: a failed
 * notification must not fail the user's request. Callers must escape user text.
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
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[${tag}] Telegram notification non-OK:`, res.status);
  } catch (err) {
    console.error(`[${tag}] Telegram notification failed:`, err instanceof Error ? err.message : 'unknown');
  }
}
