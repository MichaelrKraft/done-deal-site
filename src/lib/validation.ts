// Pure input validators shared by the public API routes (trust boundary).

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Escapes text for HTML element content and quoted attribute values (emails, Telegram HTML). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** True if the string contains ASCII control characters (CR, LF, tab, NUL, DEL...). */
export function hasControlChars(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}

/** Returns the trimmed string if it is a non-empty string of at most `max` chars, else null. */
export function pickString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

/** Like pickString, but also rejects control characters. Use for fields that land in email subjects or one-line notifications. */
export function pickSingleLine(v: unknown, max: number): string | null {
  const s = pickString(v, max);
  return s === null || hasControlChars(s) ? null : s;
}

/** Parses a JSON request body; returns null for invalid JSON or a non-object body (array, null, string). */
export async function readJsonObject(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Normalizes an email (trim + lowercase) and checks format; null if invalid. */
function pickEmail(v: unknown): string | null {
  const raw = pickSingleLine(v, 200);
  if (!raw) return null;
  const email = raw.toLowerCase();
  return EMAIL_RE.test(email) ? email : null;
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type ContactSubmission = {
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
};

/** Validates the /api/contact body. Optional phone/company: empty means null, present-but-invalid is an error. */
export function validateContact(body: Record<string, unknown>): Result<ContactSubmission> {
  const name = pickSingleLine(body.name, 100);
  if (!name) return { ok: false, error: 'Name is required (one line, max 100 characters)' };

  if (!pickString(body.email, 200)) return { ok: false, error: 'Email is required (max 200 characters)' };
  const email = pickEmail(body.email);
  if (!email) return { ok: false, error: 'Invalid email format' };

  const message = pickString(body.message, 5000);
  if (!message) return { ok: false, error: 'Message is required (max 5000 characters)' };

  const hasPhone = typeof body.phone === 'string' ? body.phone.trim().length > 0 : Boolean(body.phone);
  const phone = hasPhone ? pickSingleLine(body.phone, 30) : null;
  if (hasPhone && phone === null) return { ok: false, error: 'Phone must be one line, max 30 characters' };

  const hasCompany = typeof body.company === 'string' ? body.company.trim().length > 0 : Boolean(body.company);
  const company = hasCompany ? pickSingleLine(body.company, 200) : null;
  if (hasCompany && company === null) return { ok: false, error: 'Company must be one line, max 200 characters' };

  return { ok: true, data: { name, email, phone, company, message } };
}

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

/** Validates the beta / Your Castle signup body. All four fields required; email lowercased. */
export function validateSignup(body: Record<string, unknown>): Result<SignupInput> {
  const firstName = pickSingleLine(body.firstName, 100);
  if (!firstName) return { ok: false, error: 'First name is required (max 100 characters)' };
  const lastName = pickSingleLine(body.lastName, 100);
  if (!lastName) return { ok: false, error: 'Last name is required (max 100 characters)' };
  const email = pickEmail(body.email);
  if (!email) return { ok: false, error: 'Please enter a valid email address' };
  const phone = pickSingleLine(body.phone, 30);
  if (!phone) return { ok: false, error: 'Phone number is required (max 30 characters)' };
  return { ok: true, data: { firstName, lastName, email, phone } };
}
