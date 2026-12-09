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
