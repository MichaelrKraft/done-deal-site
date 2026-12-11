// Shared input handling for the public free-deal signup routes (beta/[slug] and yourcastle).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

/** Escapes user text for HTML email bodies and Telegram's HTML parse mode. */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function field(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
}

/** Validates and normalizes a signup body (trimmed strings, lowercased email). */
export function validateSignup(
  body: unknown,
): { ok: true; data: SignupInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const firstName = field(b.firstName, 100);
  const lastName = field(b.lastName, 100);
  const email = field(b.email, 200)?.toLowerCase() ?? null;
  const phone = field(b.phone, 30);
  if (!firstName || !lastName || !email || !phone) {
    return { ok: false, error: 'All fields are required' };
  }
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };
  return { ok: true, data: { firstName, lastName, email, phone } };
}

/** Posts to the ops Telegram chat. Never throws: a failed alert must not fail a saved signup. */
export async function sendTelegramNotification(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });
    if (!res.ok) console.error('[signup] Telegram notification failed: HTTP', res.status);
  } catch (err) {
    // Message only: the fetch error can carry the request URL, which includes the bot token.
    console.error('[signup] Telegram notification failed:', err instanceof Error ? err.message : 'unknown');
  }
}
