import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  hasControlChars,
  pickSingleLine,
  pickString,
  readJsonObject,
  validateContact,
  validateSignup,
} from '@/lib/validation';

const jsonReq = (raw: string) => new Request('http://localhost/x', { method: 'POST', body: raw });

describe('escapeHtml', () => {
  it('escapes & < > " and apostrophe', () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
    );
  });

  it('escapes the double quote so an email cannot break out of a mailto: href attribute', () => {
    expect(escapeHtml('x"onmouseover="alert(1)@evil.com')).not.toContain('"');
  });

  it('escapes & first, so existing entities are not left active', () => {
    expect(escapeHtml('&lt;script&gt;')).toBe('&amp;lt;script&amp;gt;');
  });

  it('leaves plain text, unicode and the empty string alone', () => {
    expect(escapeHtml('Zoë Müller 田中')).toBe('Zoë Müller 田中');
    expect(escapeHtml('')).toBe('');
  });
});

describe('hasControlChars', () => {
  it.each(['a\nb', 'a\rb', 'a\tb', 'a\0b', 'a\x7fb', '\x1f'])('flags %j', (s) => {
    expect(hasControlChars(s)).toBe(true);
  });

  it('allows spaces, punctuation and emoji', () => {
    expect(hasControlChars('Mary Ann O\'Neil (Denver) 🏠')).toBe(false);
    expect(hasControlChars('')).toBe(false);
  });
});

describe('pickString', () => {
  it('returns the trimmed string', () => {
    expect(pickString('  hi  ', 10)).toBe('hi');
  });

  it.each([undefined, null, 5, true, {}, [], ['a']])('rejects non-string %j', (v) => {
    expect(pickString(v, 10)).toBeNull();
  });

  it('rejects empty and whitespace-only strings', () => {
    expect(pickString('', 10)).toBeNull();
    expect(pickString('   ', 10)).toBeNull();
  });

  it('accepts exactly max characters and rejects max + 1, measured after trimming', () => {
    expect(pickString('a'.repeat(10), 10)).toBe('a'.repeat(10));
    expect(pickString('a'.repeat(11), 10)).toBeNull();
    expect(pickString(` ${'a'.repeat(10)} `, 10)).toBe('a'.repeat(10));
  });
});

describe('pickSingleLine', () => {
  it('accepts a normal line and trims edge whitespace including a trailing newline', () => {
    expect(pickSingleLine('Jane Doe', 100)).toBe('Jane Doe');
    expect(pickSingleLine('Jane Doe\n', 100)).toBe('Jane Doe');
  });

  it.each(['Jane\nBcc: victim@x.com', 'Jane\r\nSubject: hi', 'Ja\tne', 'Ja\0ne'])(
    'rejects an embedded control character (header injection) in %j',
    (v) => {
      expect(pickSingleLine(v, 100)).toBeNull();
    },
  );

  it('still enforces type and length', () => {
    expect(pickSingleLine(42, 100)).toBeNull();
    expect(pickSingleLine('a'.repeat(101), 100)).toBeNull();
  });
});

describe('readJsonObject', () => {
  it('returns a parsed object', async () => {
    expect(await readJsonObject(jsonReq('{"a":1}'))).toEqual({ a: 1 });
  });

  it.each(['', '{bad json', 'null', '[]', '[{"a":1}]', '"text"', '42', 'true'])(
    'returns null for %j',
    async (raw) => {
      expect(await readJsonObject(jsonReq(raw))).toBeNull();
    },
  );
});

describe('validateContact', () => {
  const valid = { name: ' Jane Doe ', email: ' Jane@Example.COM ', message: ' Hello ' };

  it('accepts a minimal body, trimming, lowercasing the email and nulling absent optionals', () => {
    expect(validateContact(valid)).toEqual({
      ok: true,
      data: { name: 'Jane Doe', email: 'jane@example.com', phone: null, company: null, message: 'Hello' },
    });
  });

  it('keeps provided phone and company, and treats blank ones as null', () => {
    const full = validateContact({ ...valid, phone: ' 303-555-0100 ', company: ' Acme ' });
    expect(full).toMatchObject({ ok: true, data: { phone: '303-555-0100', company: 'Acme' } });
    const blank = validateContact({ ...valid, phone: '   ', company: '' });
    expect(blank).toMatchObject({ ok: true, data: { phone: null, company: null } });
  });

  it.each([
    ['missing name', { ...valid, name: undefined }, /Name is required/],
    ['multi-line name', { ...valid, name: 'Jane\nDoe' }, /Name is required/],
    ['name over 100', { ...valid, name: 'a'.repeat(101) }, /Name is required/],
    ['missing email', { ...valid, email: undefined }, /Email is required/],
    ['email over 200', { ...valid, email: `${'a'.repeat(200)}@x.co` }, /Email is required/],
    ['email without domain dot', { ...valid, email: 'jane@example' }, /Invalid email/],
    ['email with space', { ...valid, email: 'ja ne@example.com' }, /Invalid email/],
    ['email with newline', { ...valid, email: 'jane@example.com\nbcc:x@y.com' }, /Invalid email/],
    ['missing message', { ...valid, message: '  ' }, /Message is required/],
    ['message over 5000', { ...valid, message: 'a'.repeat(5001) }, /Message is required/],
    ['phone with newline', { ...valid, phone: '555\n1234' }, /Phone/],
    ['phone over 30', { ...valid, phone: '5'.repeat(31) }, /Phone/],
    ['numeric phone', { ...valid, phone: 5551234 }, /Phone/],
    ['company with newline', { ...valid, company: 'Acme\r\nInc' }, /Company/],
    ['company over 200', { ...valid, company: 'a'.repeat(201) }, /Company/],
  ])('rejects %s', (_label, body, message) => {
    const result = validateContact(body);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });

  it('allows a multi-line message of exactly 5000 characters', () => {
    const message = `${'a'.repeat(2499)}\n${'b'.repeat(2500)}`;
    expect(validateContact({ ...valid, message })).toMatchObject({ ok: true });
  });
});

describe('validateSignup', () => {
  const valid = { firstName: ' Ada ', lastName: 'Lovelace', email: ' ADA@Example.com ', phone: '303-555-0100' };

  it('accepts a full body, trimming and lowercasing the email', () => {
    expect(validateSignup(valid)).toEqual({
      ok: true,
      data: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '303-555-0100' },
    });
  });

  it.each([
    ['missing firstName', { ...valid, firstName: undefined }, /First name/],
    ['firstName with newline', { ...valid, firstName: 'Ada\nBcc: x' }, /First name/],
    ['firstName over 100', { ...valid, firstName: 'a'.repeat(101) }, /First name/],
    ['missing lastName', { ...valid, lastName: '' }, /Last name/],
    ['missing email', { ...valid, email: undefined }, /valid email/],
    ['bad email', { ...valid, email: 'not-an-email' }, /valid email/],
    ['non-string email', { ...valid, email: ['a@b.co'] }, /valid email/],
    ['missing phone', { ...valid, phone: undefined }, /Phone number is required/],
    ['phone over 30', { ...valid, phone: '5'.repeat(31) }, /Phone number is required/],
    ['phone with CR', { ...valid, phone: '555\r1234' }, /Phone number is required/],
  ])('rejects %s', (_label, body, message) => {
    const result = validateSignup(body);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });

  it('does not strip HTML from names (escaping is the output layer job)', () => {
    const result = validateSignup({ ...valid, firstName: '<b>Ada</b>' });
    expect(result).toMatchObject({ ok: true, data: { firstName: '<b>Ada</b>' } });
  });
});
