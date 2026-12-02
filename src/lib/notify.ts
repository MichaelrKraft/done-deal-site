import { Resend } from 'resend';

/**
 * Escapes user-supplied text for HTML bodies, attribute values and Telegram HTML messages.
 * Quotes are escaped so values are safe inside attributes like href="mailto:...".
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sends a Telegram message (HTML parse mode) to the ops chat. Never throws:
 * failures are logged with a tag and status only, so a notification problem
 * cannot fail a request whose data is already saved. Callers must escape user text.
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
    });
    if (!res.ok) console.error(`[${tag}] Telegram notification failed: HTTP ${res.status}`);
  } catch (err) {
    console.error(`[${tag}] Telegram notification failed:`, err instanceof Error ? err.message : 'unknown error');
  }
}

type EmailMessage = { from: string; to: string[]; subject: string; html: string; replyTo?: string };

/**
 * Sends an email through Resend. Never throws. Resend reports API failures in
 * the returned `error` (it does not throw), so that is checked and logged by
 * error name only (Resend messages can contain recipient addresses).
 */
export async function sendEmail(tag: string, message: EmailMessage): Promise<void> {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send(message);
    if (error) console.error(`[${tag}] Resend send failed: ${error.name} (HTTP ${error.statusCode ?? 'n/a'})`);
  } catch (err) {
    console.error(`[${tag}] Resend send threw:`, err instanceof Error ? err.name : 'unknown error');
  }
}
