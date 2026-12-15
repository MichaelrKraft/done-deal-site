export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Rejects control chars (header/log injection).
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/** Escapes text for HTML bodies, attribute values and Telegram's HTML parse mode. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Returns the trimmed string, or null if not a string, empty, or longer than `max`. */
export function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

/** Validates a beta/event signup body. Email is lowercased. */
export function validateSignup(
  body: unknown,
): { ok: true; data: SignupInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid request body' };
  const b = body as Record<string, unknown>;

  const firstName = pickString(b.firstName, 100);
  const lastName = pickString(b.lastName, 100);
  if (!firstName || !lastName) return { ok: false, error: 'First and last name are required (max 100 characters each)' };

  const emailRaw = pickString(b.email, 200);
  if (!emailRaw) return { ok: false, error: 'Email is required (max 200 characters)' };
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };

  const phone = pickString(b.phone, 30);
  if (!phone) return { ok: false, error: 'Phone is required (max 30 characters)' };

  if ([firstName, lastName, email, phone].some((v) => CONTROL_CHARS_RE.test(v))) {
    return { ok: false, error: 'Invalid characters in form' };
  }

  return { ok: true, data: { firstName, lastName, email, phone } };
}

/** Message-only error text for logs: PostgREST `details` can echo row values (PII), so never log the whole object. */
export function safeErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return 'unknown';
}

/** Postgres unique_violation. */
export function isUniqueViolation(err: unknown): boolean {
  return !!err && typeof err === 'object' && 'code' in err && err.code === '23505';
}
