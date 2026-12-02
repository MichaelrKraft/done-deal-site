import { describe, expect, it } from 'vitest';
import { isValidBetaSlug, parseSignup } from '@/lib/signup';

const VALID = { firstName: 'Ana', lastName: "O'Neil-Smith", email: 'ana@example.com', phone: '(303) 555-0100' };

describe('parseSignup', () => {
  it('accepts a valid body and returns trimmed values', () => {
    expect(parseSignup({ ...VALID, firstName: '  Ana ', phone: ' 303-555-0100 ' })).toEqual({
      ok: true,
      data: { ...VALID, phone: '303-555-0100' },
    });
  });

  it('accepts accented and non-Latin names', () => {
    expect(parseSignup({ ...VALID, firstName: 'José', lastName: 'Müller' }).ok).toBe(true);
  });

  // Regression (1c1c469): names go into the welcome email subject and body, so markup is rejected.
  it('rejects markup in the first name', () => {
    expect(parseSignup({ ...VALID, firstName: '<a href=x>' })).toEqual({
      ok: false,
      error: 'Please enter a valid name (letters only, max 50 characters)',
    });
  });

  it('rejects a URL in the last name and names over 50 characters', () => {
    expect(parseSignup({ ...VALID, lastName: 'evil.com/phish?x=1' }).ok).toBe(false);
    expect(parseSignup({ ...VALID, firstName: 'a'.repeat(51) }).ok).toBe(false);
    expect(parseSignup({ ...VALID, firstName: 'a'.repeat(50) }).ok).toBe(true);
  });

  // Regression (1c1c469): the duplicate check used the raw email while the insert trimmed it.
  it('trims and lowercases the email', () => {
    const result = parseSignup({ ...VALID, email: ' A@B.co ' });
    expect(result).toEqual({ ok: true, data: { ...VALID, email: 'a@b.co' } });
  });

  // Regression (1c1c469): non-string fields threw a TypeError (500) instead of a 400.
  it('rejects non-string fields', () => {
    expect(parseSignup({ ...VALID, email: 5 })).toEqual({ ok: false, error: 'All fields are required' });
    expect(parseSignup({ ...VALID, phone: null }).ok).toBe(false);
  });

  it('rejects non-object bodies', () => {
    expect(parseSignup(null).ok).toBe(false);
    expect(parseSignup('ana@example.com').ok).toBe(false);
  });

  it('rejects blank fields', () => {
    expect(parseSignup({ ...VALID, lastName: '   ' })).toEqual({ ok: false, error: 'All fields are required' });
  });

  it('rejects malformed and over-long emails', () => {
    expect(parseSignup({ ...VALID, email: 'not-an-email' })).toEqual({
      ok: false,
      error: 'Please enter a valid email address',
    });
    expect(parseSignup({ ...VALID, email: `${'a'.repeat(195)}@b.com` }).ok).toBe(false);
  });

  // Regression (1c1c469): phone needs at least 7 digits.
  it('rejects a phone with fewer than 7 digits', () => {
    expect(parseSignup({ ...VALID, phone: '123' })).toEqual({ ok: false, error: 'Please enter a valid phone number' });
  });

  it('rejects a phone over 30 characters', () => {
    expect(parseSignup({ ...VALID, phone: '1'.repeat(31) }).ok).toBe(false);
  });
});

describe('isValidBetaSlug', () => {
  // Regression (b729a90): slugs are validated before any query.
  it('accepts lowercase slugs with digits and hyphens', () => {
    expect(isValidBetaSlug('exprealty')).toBe(true);
    expect(isValidBetaSlug('your-castle-2026')).toBe(true);
  });

  it('rejects spaces, capitals and PostgREST filter syntax', () => {
    expect(isValidBetaSlug('Exp Realty')).toBe(false);
    expect(isValidBetaSlug('a,b.or(x)')).toBe(false);
    expect(isValidBetaSlug('')).toBe(false);
    expect(isValidBetaSlug('a'.repeat(65))).toBe(false);
  });
});
