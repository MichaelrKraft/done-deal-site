export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pick(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  return trimmed.length === 0 || trimmed.length > max ? null : trimmed;
}

/**
 * Validates and normalizes a beta/Your Castle signup body (trimmed fields, lowercased email).
 * Rejects non-objects, non-string or empty fields, over-long fields and malformed emails.
 */
export function validateSignup(
  body: unknown,
): { ok: true; data: SignupInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'All fields are required' };
  }
  const b = body as Record<string, unknown>;
  const firstName = pick(b.firstName, 100);
  const lastName = pick(b.lastName, 100);
  const emailRaw = pick(b.email, 200);
  const phone = pick(b.phone, 30);
  if (!firstName || !lastName || !emailRaw || !phone) {
    return { ok: false, error: 'All fields are required (names max 100, phone max 30 characters)' };
  }
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Please enter a valid email address' };
  return { ok: true, data: { firstName, lastName, email, phone } };
}
