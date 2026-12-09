import { describe, expect, it } from 'vitest';
import { EMAIL_RE, pickString, validateSignup } from '@/lib/validate';

describe('pickString', () => {
  it('Task 2: rejects non-strings (the old .trim() crash)', () => {
    for (const v of [undefined, null, 42, true, {}, ['a']]) expect(pickString(v, 10)).toBeNull();
  });

  it('Task 2: rejects empty, whitespace-only and over-long values', () => {
    expect(pickString('', 10)).toBeNull();
    expect(pickString('   ', 10)).toBeNull();
    expect(pickString('x'.repeat(11), 10)).toBeNull();
  });

  it('Task 2: returns the trimmed value and measures the cap after trimming', () => {
    expect(pickString('  hi  ', 10)).toBe('hi');
    expect(pickString(`  ${'x'.repeat(10)}  `, 10)).toBe('x'.repeat(10));
  });
});

describe('EMAIL_RE', () => {
  it('accepts a normal address and rejects malformed ones', () => {
    expect(EMAIL_RE.test('a@b.co')).toBe(true);
    for (const bad of ['not-an-email', 'a@b', '@b.co', 'a b@c.co', 'a@b .co']) {
      expect(EMAIL_RE.test(bad)).toBe(false);
    }
  });
});

describe('validateSignup', () => {
  const good = { firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', phone: '555-0100' };

  it('Task 2: null or non-object body gives "Invalid body"', () => {
    for (const b of [null, undefined, 'str', 7]) {
      expect(validateSignup(b)).toEqual({ ok: false, error: 'Invalid body' });
    }
  });

  it('Task 2: a number in any field gives "All fields are required"', () => {
    for (const key of Object.keys(good)) {
      expect(validateSignup({ ...good, [key]: 123 })).toEqual({ ok: false, error: 'All fields are required' });
    }
  });

  it('Task 2: a bad email gives "Invalid email format"', () => {
    expect(validateSignup({ ...good, email: 'not-an-email' })).toEqual({ ok: false, error: 'Invalid email format' });
  });

  it('Task 2: trims every field and lower-cases the email', () => {
    expect(validateSignup({ firstName: ' Ann ', lastName: ' Lee ', email: '  ANN@Example.COM ', phone: ' 555 ' }))
      .toEqual({ ok: true, data: { firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', phone: '555' } });
  });

  it('Task 2: enforces caps (name 100, email 200, phone 30)', () => {
    const at = (n: number) => `${'a'.repeat(n - 6)}@b.com`;
    expect(validateSignup({ ...good, firstName: 'x'.repeat(100), email: at(200), phone: '1'.repeat(30) }).ok).toBe(true);
    expect(validateSignup({ ...good, firstName: 'x'.repeat(101) }).ok).toBe(false);
    expect(validateSignup({ ...good, lastName: 'x'.repeat(101) }).ok).toBe(false);
    expect(validateSignup({ ...good, email: at(201) }).ok).toBe(false);
    expect(validateSignup({ ...good, phone: '1'.repeat(31) }).ok).toBe(false);
  });
});
