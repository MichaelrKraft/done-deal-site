import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, parseSignup, pickString } from './validation.ts';

const valid = { firstName: ' Ann ', lastName: 'Lee', email: ' ANN@Example.COM ', phone: '303-555-0100' };

test('escapeHtml neutralises tags, quotes and ampersands', () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('pickString trims, and rejects non-strings, empty and over-long values', () => {
  assert.equal(pickString('  hi ', 5), 'hi');
  assert.equal(pickString('   ', 5), null);
  assert.equal(pickString(42, 5), null);
  assert.equal(pickString('abcdef', 5), null);
});

test('parseSignup trims names and lowercases the email', () => {
  const r = parseSignup(valid);
  assert.deepEqual(r, {
    ok: true,
    data: { firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', phone: '303-555-0100' },
  });
});

test('parseSignup rejects a non-object body (invalid JSON becomes null upstream)', () => {
  for (const body of [null, undefined, 'x', 7]) assert.equal(parseSignup(body).ok, false);
});

test('parseSignup rejects non-string fields instead of throwing (was a 500 on .trim())', () => {
  assert.equal(parseSignup({ ...valid, firstName: 123 }).ok, false);
  assert.equal(parseSignup({ ...valid, email: { a: 1 } }).ok, false);
});

test('parseSignup rejects missing fields, a bad email and over-long values', () => {
  assert.equal(parseSignup({ ...valid, phone: '' }).ok, false);
  assert.equal(parseSignup({ ...valid, email: 'not-an-email' }).ok, false);
  assert.equal(parseSignup({ ...valid, firstName: 'x'.repeat(101) }).ok, false);
  assert.equal(parseSignup({ ...valid, phone: '1'.repeat(31) }).ok, false);
});
