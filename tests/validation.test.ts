import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, pickString, readJsonObject, validateSignup } from '../src/lib/validation.ts';

const valid = { firstName: ' Ada ', lastName: 'Lovelace', email: ' Ada@Example.COM ', phone: '(303) 555-0142' };

test('escapeHtml escapes tags, ampersands and both quote kinds (attribute-safe)', () => {
  assert.equal(escapeHtml(`<b onclick="x">&'`), '&lt;b onclick=&quot;x&quot;&gt;&amp;&#39;');
});

test('pickString trims, rejects non-strings, empty and over-length', () => {
  assert.equal(pickString('  hi  ', 5), 'hi');
  assert.equal(pickString(42, 5), null);
  assert.equal(pickString('   ', 5), null);
  assert.equal(pickString('abcdef', 5), null);
  assert.equal(pickString('abcde', 5), 'abcde');
});

test('readJsonObject returns null for malformed JSON, arrays and scalars (route answers 400, not 500)', async () => {
  const post = (body: string) => new Request('http://x', { method: 'POST', body });
  assert.equal(await readJsonObject(post('{nope')), null);
  assert.equal(await readJsonObject(post('[1]')), null);
  assert.equal(await readJsonObject(post('"s"')), null);
  assert.equal(await readJsonObject(post('null')), null);
  assert.deepEqual(await readJsonObject(post('{"a":1}')), { a: 1 });
});

test('validateSignup trims and lowercases a valid submission', () => {
  const r = validateSignup(valid);
  assert.ok(r.ok);
  assert.deepEqual(r.data, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    phone: '(303) 555-0142',
  });
});

test('validateSignup rejects non-string fields instead of throwing (was TypeError -> 500)', () => {
  const r = validateSignup({ ...valid, email: { toLowerCase: 1 } });
  assert.equal(r.ok, false);
  assert.equal(validateSignup({ ...valid, firstName: 123 }).ok, false);
});

test('validateSignup rejects missing fields, bad email, short phone and oversized values', () => {
  assert.equal(validateSignup({ ...valid, lastName: '' }).ok, false);
  assert.equal(validateSignup({ ...valid, email: 'not-an-email' }).ok, false);
  assert.equal(validateSignup({ ...valid, phone: 'n/a' }).ok, false);
  assert.equal(validateSignup({ ...valid, firstName: 'x'.repeat(101) }).ok, false);
  assert.equal(validateSignup({ ...valid, phone: '1'.repeat(31) }).ok, false);
});
