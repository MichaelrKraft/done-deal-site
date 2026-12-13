// Shared input validation + HTML escaping for API routes (contact, signups).

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Escapes text for HTML bodies AND quoted attributes (email templates, Telegram HTML). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Trimmed string if non-empty and within `max` chars, else null. */
export function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

/** Parses a JSON object body. Null for malformed JSON, arrays, or non-objects (caller returns 400). */
export async function readJsonObject(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

/** Validates the beta / Your Castle signup form. Email is lowercased. */
export function validateSignup(
  body: Record<string, unknown>,
): { ok: true; data: SignupInput } | { ok: false; error: string } {
  const firstName = pickString(body.firstName, 100);
  const lastName = pickString(body.lastName, 100);
  const emailRaw = pickString(body.email, 200);
  const phone = pickString(body.phone, 30);

  if (!firstName || !lastName || !emailRaw || !phone) {
    return { ok: false, error: 'All fields are required (names max 100 characters, phone max 30)' };
  }
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email format' };
  if (phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'Invalid phone number' };

  return { ok: true, data: { firstName, lastName, email, phone } };
}
