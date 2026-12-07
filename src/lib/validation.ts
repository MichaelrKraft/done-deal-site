// Pure input helpers shared by the API routes. No I/O, so they are unit-testable.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_TTS_TEXT = 300;

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type Validated<T> = { ok: true; data: T } | { ok: false; error: string };

/** Escapes text for safe use inside HTML element bodies and quoted attributes. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Collapses CR/LF runs to a single space so a value cannot break a header or subject line. */
export function stripCrLf(s: string): string {
  return s.replace(/[\r\n]+/g, ' ');
}

/** Returns the trimmed string when it is a string of 1..max chars, otherwise null. */
function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

/** Validates and normalizes a beta/Your Castle signup body (trimmed, email lowercased, length-capped). */
export function validateSignup(body: unknown): Validated<SignupInput> {
  if (!body || typeof body !== 'object') return { ok: false, error: 'All fields are required' };
  const b = body as Record<string, unknown>;

  const firstName = pickString(b.firstName, 50);
  if (!firstName) return { ok: false, error: 'First name is required (max 50 characters)' };
  const lastName = pickString(b.lastName, 50);
  if (!lastName) return { ok: false, error: 'Last name is required (max 50 characters)' };

  const emailRaw = pickString(b.email, 254);
  if (!emailRaw) return { ok: false, error: 'Email is required (max 254 characters)' };
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };

  const phone = pickString(b.phone, 30);
  if (!phone) return { ok: false, error: 'Phone is required (max 30 characters)' };

  return {
    ok: true,
    data: {
      firstName: stripCrLf(firstName),
      lastName: stripCrLf(lastName),
      email,
      phone: stripCrLf(phone),
    },
  };
}

/** Validates the /api/voice-demo body: `text` must be a non-empty string of at most MAX_TTS_TEXT chars. */
export function validateTtsText(body: unknown): Validated<string> {
  if (!body || typeof body !== 'object') return { ok: false, error: 'text is required' };
  const text = (body as Record<string, unknown>).text;
  if (typeof text !== 'string' || text.trim().length === 0) {
    return { ok: false, error: 'text is required' };
  }
  const trimmed = text.trim();
  if (trimmed.length > MAX_TTS_TEXT) {
    return { ok: false, error: `text exceeds ${MAX_TTS_TEXT} character limit` };
  }
  return { ok: true, data: trimmed };
}
