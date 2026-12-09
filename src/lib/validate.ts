// Shared request-body validation for API routes.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Returns the trimmed string when `v` is a string of 1..max characters after
 * trimming; otherwise null (non-strings, empty/whitespace-only and over-long values).
 */
export function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

export type SignupFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

/**
 * Validates a beta / Your Castle signup body. Every field must be a non-empty
 * string within its length cap; the email is lower-cased and format-checked.
 */
export function validateSignup(
  body: unknown,
): { ok: true; data: SignupFields } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Invalid body' };
  const b = body as Record<string, unknown>;

  const firstName = pickString(b.firstName, 100);
  const lastName = pickString(b.lastName, 100);
  const emailRaw = pickString(b.email, 200);
  const phone = pickString(b.phone, 30);
  if (!firstName || !lastName || !emailRaw || !phone) {
    return { ok: false, error: 'All fields are required' };
  }

  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };

  return { ok: true, data: { firstName, lastName, email, phone } };
}
