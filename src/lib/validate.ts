export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Brokerage slugs in beta_brokerages are lowercase words joined by hyphens.
export const SLUG_RE = /^[a-z0-9-]{1,64}$/;

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Returns `v` trimmed if it is a non-empty string of at most `max` characters, else null.
 * Single-line fields (the default) also reject control characters such as newlines, which
 * would otherwise end up in email subjects and notification lines.
 */
export function pickString(v: unknown, max: number, multiline = false): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  if (!multiline && CONTROL_CHARS.test(trimmed)) return null;
  return trimmed;
}

export type Signup = { firstName: string; lastName: string; email: string; phone: string };

/**
 * Validates a beta / Your Castle signup body. Every field is required, single-line and
 * length-capped; the email is lowercased and format-checked.
 */
export function validateSignup(body: Record<string, unknown>): { ok: true; data: Signup } | { ok: false; error: string } {
  const firstName = pickString(body.firstName, 100);
  if (!firstName) return { ok: false, error: 'First name is required (one line, max 100 characters)' };
  const lastName = pickString(body.lastName, 100);
  if (!lastName) return { ok: false, error: 'Last name is required (one line, max 100 characters)' };
  const email = pickString(body.email, 200)?.toLowerCase();
  if (!email) return { ok: false, error: 'Email is required (max 200 characters)' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };
  const phone = pickString(body.phone, 30);
  if (!phone) return { ok: false, error: 'Phone is required (one line, max 30 characters)' };
  return { ok: true, data: { firstName, lastName, email, phone } };
}
