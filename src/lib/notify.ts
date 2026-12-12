import { Resend, type CreateEmailOptions } from 'resend';

// Best-effort side-channel notifications. They never throw: a failed notification must not
// turn an already-saved submission into a 500. Failures are logged without recipients or content.

/** Sends a Telegram message (HTML parse mode; caller must escape user input). Returns true on success. */
export async function sendTelegram(tag: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[${tag}] Telegram notification failed: HTTP ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error(`[${tag}] Telegram notification failed:`, err instanceof Error ? err.name : 'unknown');
    return false;
  }
}

/** Sends an email via Resend. Resend reports API errors in `{ error }` rather than throwing, so both paths are checked. */
export async function sendEmail(tag: string, payload: CreateEmailOptions): Promise<boolean> {
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(payload);
    if (error) {
      console.error(`[${tag}] Resend send failed: ${error.name} (status ${error.statusCode ?? 'n/a'})`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[${tag}] Resend send failed:`, err instanceof Error ? err.message : 'unknown');
    return false;
  }
}
