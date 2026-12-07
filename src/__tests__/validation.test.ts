import { describe, expect, it } from 'vitest';
import {
  EMAIL_RE,
  MAX_TTS_TEXT,
  escapeHtml,
  stripCrLf,
  validateSignup,
  validateTtsText,
} from '@/lib/validation';

const validSignup = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '303-555-0100',
};

describe('escapeHtml (unescaped user input in emails and Telegram)', () => {
  it('escapes a script tag so it cannot run', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('escapes double quotes so a value cannot break out of an href attribute', () => {
    expect(escapeHtml('a"onmouseover=x')).toBe('a&quot;onmouseover=x');
  });

  it('escapes single quotes', () => {
    expect(escapeHtml("O'Brien")).toBe('O&#39;Brien');
  });

  it('escapes ampersands first so entities are not double-decoded', () => {
    expect(escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });

  it('leaves safe text and the empty string untouched', () => {
    expect(escapeHtml('Plain text 123')).toBe('Plain text 123');
    expect(escapeHtml('')).toBe('');
  });

  it('never leaves a raw angle bracket or quote in the output', () => {
    const out = escapeHtml(`<img src="x" onerror='y'>&`);
    expect(out).not.toMatch(/[<>"']/);
  });
});

describe('stripCrLf (header injection through the email subject)', () => {
  it('replaces a CRLF pair with a single space', () => {
    expect(stripCrLf('Mike\r\nBcc: evil@example.com')).toBe('Mike Bcc: evil@example.com');
  });

  it('collapses runs of CR and LF into one space', () => {
    expect(stripCrLf('a\n\n\r\rb')).toBe('a b');
  });

  it('leaves text without line breaks unchanged', () => {
    expect(stripCrLf('no breaks')).toBe('no breaks');
  });

  it('never leaves a CR or LF behind', () => {
    expect(stripCrLf('\rx\ny\r\nz\n')).not.toMatch(/[\r\n]/);
  });
});

describe('EMAIL_RE', () => {
  it.each(['a@b.co', 'first.last+tag@sub.example.com'])('accepts %s', (email) => {
    expect(EMAIL_RE.test(email)).toBe(true);
  });

  it.each(['', 'plain', 'a@b', '@b.co', 'a@.co', 'a b@c.co', 'a@b@c.co'])('rejects %j', (email) => {
    expect(EMAIL_RE.test(email)).toBe(false);
  });
});

describe('validateSignup', () => {
  it('accepts a valid body and returns the same fields', () => {
    expect(validateSignup(validSignup)).toEqual({ ok: true, data: validSignup });
  });

  it('trims every field and lowercases the email', () => {
    const result = validateSignup({
      firstName: '  Ada ',
      lastName: ' Lovelace  ',
      email: '  ADA@Example.COM ',
      phone: ' 303-555-0100 ',
    });
    expect(result).toEqual({ ok: true, data: validSignup });
  });

  it('strips CR/LF out of names and phone so they cannot break a subject line', () => {
    const result = validateSignup({ ...validSignup, firstName: 'Ada\r\nBcc: x@y.co', phone: '303\n555' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.firstName).toBe('Ada Bcc: x@y.co');
    expect(result.data.phone).toBe('303 555');
  });

  it('does not HTML-escape stored values (escaping happens where they are rendered)', () => {
    const result = validateSignup({ ...validSignup, firstName: '<b>Ada</b>' });
    expect(result).toMatchObject({ ok: true, data: { firstName: '<b>Ada</b>' } });
  });

  it.each([null, undefined, 'string', 42, true])('rejects the non-object body %j', (body) => {
    expect(validateSignup(body)).toEqual({ ok: false, error: 'All fields are required' });
  });

  it.each(['firstName', 'lastName', 'email', 'phone'])('rejects a missing %s', (field) => {
    const body: Record<string, unknown> = { ...validSignup };
    delete body[field];
    expect(validateSignup(body).ok).toBe(false);
  });

  it.each(['firstName', 'lastName', 'email', 'phone'])('rejects a whitespace-only %s', (field) => {
    expect(validateSignup({ ...validSignup, [field]: '   \t ' }).ok).toBe(false);
  });

  it.each([123, null, ['Ada'], { a: 1 }])('rejects a non-string firstName %j', (firstName) => {
    expect(validateSignup({ ...validSignup, firstName }).ok).toBe(false);
  });

  it('caps names at 50 characters', () => {
    expect(validateSignup({ ...validSignup, firstName: 'a'.repeat(50) }).ok).toBe(true);
    expect(validateSignup({ ...validSignup, firstName: 'a'.repeat(51) }).ok).toBe(false);
    expect(validateSignup({ ...validSignup, lastName: 'a'.repeat(51) }).ok).toBe(false);
  });

  it('caps phone at 30 characters', () => {
    expect(validateSignup({ ...validSignup, phone: '1'.repeat(30) }).ok).toBe(true);
    expect(validateSignup({ ...validSignup, phone: '1'.repeat(31) }).ok).toBe(false);
  });

  it('caps email at 254 characters', () => {
    const atLimit = `${'a'.repeat(242)}@example.com`;
    expect(atLimit).toHaveLength(254);
    expect(validateSignup({ ...validSignup, email: atLimit }).ok).toBe(true);
    expect(validateSignup({ ...validSignup, email: `a${atLimit}` }).ok).toBe(false);
  });

  it.each(['no-at-sign', 'a@b', 'a b@c.co'])('rejects the bad email %j with a format error', (email) => {
    expect(validateSignup({ ...validSignup, email })).toEqual({ ok: false, error: 'Invalid email format' });
  });

  it('measures the length cap after trimming, not before', () => {
    expect(validateSignup({ ...validSignup, firstName: ` ${'a'.repeat(50)} ` }).ok).toBe(true);
  });
});

describe('validateTtsText (open paid TTS endpoint)', () => {
  it('returns the trimmed text', () => {
    expect(validateTtsText({ text: '  Hello there  ' })).toEqual({ ok: true, data: 'Hello there' });
  });

  it('accepts exactly MAX_TTS_TEXT characters and rejects one more', () => {
    expect(MAX_TTS_TEXT).toBe(300);
    expect(validateTtsText({ text: 'a'.repeat(MAX_TTS_TEXT) }).ok).toBe(true);
    expect(validateTtsText({ text: 'a'.repeat(MAX_TTS_TEXT + 1) })).toEqual({
      ok: false,
      error: 'text exceeds 300 character limit',
    });
  });

  it.each(['', '   ', '\n\t'])('rejects the blank text %j', (text) => {
    expect(validateTtsText({ text })).toEqual({ ok: false, error: 'text is required' });
  });

  it.each([null, undefined, 'text', 7, []])('rejects the non-object body %j', (body) => {
    expect(validateTtsText(body).ok).toBe(false);
  });

  it.each([123, null, undefined, ['a'], { a: 1 }, true])('rejects non-string text %j', (text) => {
    expect(validateTtsText({ text })).toEqual({ ok: false, error: 'text is required' });
  });
});
