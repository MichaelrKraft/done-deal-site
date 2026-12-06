// Pure input helpers shared by the API routes. No imports, so node:test can load it directly.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Escape text before putting it in an HTML email or a Telegram `parse_mode: HTML` message. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Trimmed string, or null when not a string, empty, or longer than `max`. */
export function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

export type Signup = { firstName: string; lastName: string; email: string; phone: string };

export type SignupResult = { ok: true; data: Signup } | { ok: false; error: string };

/** Validate a beta / Your Castle signup body. Email is lowercased. */
export function parseSignup(body: unknown): SignupResult {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Invalid request' };
  const b = body as Record<string, unknown>;

  const firstName = pickString(b.firstName, 100);
  if (!firstName) return { ok: false, error: 'First name is required (max 100 characters)' };

  const lastName = pickString(b.lastName, 100);
  if (!lastName) return { ok: false, error: 'Last name is required (max 100 characters)' };

  const emailRaw = pickString(b.email, 200);
  if (!emailRaw) return { ok: false, error: 'Email is required (max 200 characters)' };
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };

  const phone = pickString(b.phone, 30);
  if (!phone) return { ok: false, error: 'Phone is required (max 30 characters)' };

  return { ok: true, data: { firstName, lastName, email, phone } };
}
