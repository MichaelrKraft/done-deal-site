import { describe, expect, it } from 'vitest';
import { EMAIL_RE, SLUG_RE, pickString, validateSignup } from '@/lib/validate';

describe('pickString', () => {
  it('rejects newlines in single-line fields, allows them when multiline (03e387a)', () => {
    expect(pickString('a\nb', 100)).toBeNull();
    expect(pickString('a\nb', 100, true)).toBe('a\nb');
  });

  it('rejects other control characters in single-line fields (03e387a)', () => {
    expect(pickString('a\rb', 100)).toBeNull();
    expect(pickString('a\tb', 100)).toBeNull();
    expect(pickString('a\u0000b', 100)).toBeNull();
    expect(pickString('a\u001fb', 100)).toBeNull();
    expect(pickString('a\u007fb', 100)).toBeNull();
  });

  it('trims surrounding whitespace, including a trailing newline on a single-line field', () => {
    expect(pickString('  x  ', 100)).toBe('x');
    expect(pickString('Jane\n', 100)).toBe('Jane');
    expect(pickString('\n  line one\nline two \n', 100, true)).toBe('line one\nline two');
  });

  it('rejects empty, whitespace-only and non-string values', () => {
    expect(pickString('', 100)).toBeNull();
    expect(pickString('   ', 100)).toBeNull();
    expect(pickString(5, 100)).toBeNull();
    expect(pickString(null, 100)).toBeNull();
    expect(pickString(undefined, 100)).toBeNull();
    expect(pickString({ toString: () => 'x' }, 100)).toBeNull();
    expect(pickString(['x'], 100)).toBeNull();
  });

  it('accepts exactly max characters and rejects max + 1, measured after trimming', () => {
    expect(pickString('a'.repeat(100), 100)).toBe('a'.repeat(100));
    expect(pickString('a'.repeat(101), 100)).toBeNull();
    expect(pickString(`  ${'a'.repeat(100)}  `, 100)).toBe('a'.repeat(100));
  });
});

describe('validateSignup', () => {
  const valid = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', phone: '303-555-0100' };

  it('accepts a valid signup unchanged', () => {
    expect(validateSignup(valid)).toEqual({ ok: true, data: valid });
  });

  it('rejects a numeric first name instead of crashing on .trim() (883060e)', () => {
    expect(validateSignup({ ...valid, firstName: 5 })).toEqual({
      ok: false,
      error: 'First name is required (one line, max 100 characters)',
    });
  });

  it('trims and lowercases the email (883060e)', () => {
    const result = validateSignup({ ...valid, email: ' A@B.CO ' });
    expect(result).toEqual({ ok: true, data: { ...valid, email: 'a@b.co' } });
  });

  it('rejects a malformed email (883060e)', () => {
    expect(validateSignup({ ...valid, email: 'nope' })).toEqual({ ok: false, error: 'Invalid email format' });
  });

  it('requires every field (883060e)', () => {
    for (const field of ['firstName', 'lastName', 'email', 'phone'] as const) {
      const body: Record<string, unknown> = { ...valid };
      delete body[field];
      const result = validateSignup(body);
      expect(result.ok, field).toBe(false);
    }
    expect(validateSignup({ ...valid, phone: undefined })).toEqual({
      ok: false,
      error: 'Phone is required (one line, max 30 characters)',
    });
  });

  it('enforces the 100 / 100 / 200 / 30 length caps (883060e)', () => {
    expect(validateSignup({ ...valid, firstName: 'a'.repeat(101) }).ok).toBe(false);
    expect(validateSignup({ ...valid, lastName: 'a'.repeat(101) }).ok).toBe(false);
    expect(validateSignup({ ...valid, email: `${'a'.repeat(195)}@b.co` }).ok).toBe(true); // 200 chars
    expect(validateSignup({ ...valid, email: `${'a'.repeat(196)}@b.co` }).ok).toBe(false); // 201 chars
    expect(validateSignup({ ...valid, phone: '1'.repeat(31) }).ok).toBe(false);
    expect(validateSignup({ ...valid, phone: '1'.repeat(30) }).ok).toBe(true);
  });

  it('rejects multi-line values in any field (883060e)', () => {
    expect(validateSignup({ ...valid, lastName: 'Doe\nBcc: x@y.co' }).ok).toBe(false);
    expect(validateSignup({ ...valid, phone: '1\n2' }).ok).toBe(false);
  });
});

describe('EMAIL_RE', () => {
  it.each(['a@b.co', 'first.last+tag@sub.example.com'])('accepts %s', (email) => {
    expect(EMAIL_RE.test(email)).toBe(true);
  });

  it.each(['nope', 'a@b', '@b.co', 'a@.co', 'a b@c.co', 'a@b@c.co', ''])('rejects %j', (email) => {
    expect(EMAIL_RE.test(email)).toBe(false);
  });
});

describe('SLUG_RE (883060e)', () => {
  it.each(['yourcastle', 'a', 'brokerage-2026', 'a'.repeat(64)])('accepts %s', (slug) => {
    expect(SLUG_RE.test(slug)).toBe(true);
  });

  it.each(['', 'BAD SLUG', 'YourCastle', '../etc', 'a_b', 'a.b', 'a'.repeat(65), 'a\n'])('rejects %j', (slug) => {
    expect(SLUG_RE.test(slug)).toBe(false);
  });
});
