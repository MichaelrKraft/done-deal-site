export type Signup = { firstName: string; lastName: string; email: string; phone: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Letters (any language), spaces, apostrophes, periods and hyphens. Blocks markup and URLs,
// since first names go into the welcome email subject and body.
const NAME_RE = /^[\p{L}\p{M}' .-]{1,50}$/u;
const SLUG_RE = /^[a-z0-9-]{1,64}$/;

/** True when `slug` has the shape of a beta brokerage slug (lowercase letters, digits, hyphens). */
export function isValidBetaSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

/**
 * Validates and normalizes a signup request body from the public signup forms.
 * Returns trimmed values with a lowercased email, or a client-safe error message.
 */
export function parseSignup(body: unknown): { ok: true; data: Signup } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'All fields are required' };
  const { firstName, lastName, email, phone } = body as Record<string, unknown>;
  if (typeof firstName !== 'string' || typeof lastName !== 'string' || typeof email !== 'string' || typeof phone !== 'string') {
    return { ok: false, error: 'All fields are required' };
  }
  const data: Signup = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
  };
  if (!data.firstName || !data.lastName || !data.email || !data.phone) {
    return { ok: false, error: 'All fields are required' };
  }
  if (!NAME_RE.test(data.firstName) || !NAME_RE.test(data.lastName)) {
    return { ok: false, error: 'Please enter a valid name (letters only, max 50 characters)' };
  }
  if (data.email.length > 200 || !EMAIL_RE.test(data.email)) {
    return { ok: false, error: 'Please enter a valid email address' };
  }
  if (data.phone.length > 30 || (data.phone.match(/\d/g) ?? []).length < 7) {
    return { ok: false, error: 'Please enter a valid phone number' };
  }
  return { ok: true, data };
}
