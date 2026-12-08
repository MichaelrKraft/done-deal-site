import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateSignup } from '@/lib/signup-validation';

const valid = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', phone: '555-0100' };

function failure(body: unknown): string {
  const result = validateSignup(body);
  assert.equal(result.ok, false);
  return result.ok ? '' : result.error;
}

describe('validateSignup', () => {
  it('accepts a good body and returns trimmed fields with a lowercased email', () => {
    const result = validateSignup({ firstName: '  Jane ', lastName: ' Doe', email: ' Jane@Example.COM ', phone: ' 555-0100 ' });
    assert.deepEqual(result, { ok: true, data: { ...valid } });
  });

  it('1f7ee0f: rejects bodies that are not plain objects (null, array, string, number, undefined)', () => {
    for (const body of [null, undefined, [], 'text', 42]) assert.match(failure(body), /required/i);
  });

  it('1f7ee0f: firstName: 123 is rejected instead of crashing later', () => {
    assert.match(failure({ ...valid, firstName: 123 }), /required/i);
  });

  it('1f7ee0f: rejects every non-string field type', () => {
    for (const field of ['firstName', 'lastName', 'email', 'phone']) {
      for (const bad of [123, true, null, {}, ['a']]) assert.match(failure({ ...valid, [field]: bad }), /required/i, `${field}=${JSON.stringify(bad)}`);
    }
  });

  it('rejects missing, empty and whitespace-only fields', () => {
    for (const field of ['firstName', 'lastName', 'email', 'phone']) {
      assert.match(failure({ ...valid, [field]: undefined }), /required/i);
      assert.match(failure({ ...valid, [field]: '' }), /required/i);
      assert.match(failure({ ...valid, [field]: '   ' }), /required/i);
    }
  });

  it('1f7ee0f: enforces length caps (names 100, email 200, phone 30), measured after trimming', () => {
    assert.equal(validateSignup({ ...valid, firstName: 'a'.repeat(100) }).ok, true);
    assert.equal(validateSignup({ ...valid, firstName: `  ${'a'.repeat(100)}  ` }).ok, true);
    assert.equal(validateSignup({ ...valid, firstName: 'a'.repeat(101) }).ok, false);
    assert.equal(validateSignup({ ...valid, lastName: 'a'.repeat(101) }).ok, false);
    assert.equal(validateSignup({ ...valid, phone: '1'.repeat(30) }).ok, true);
    assert.equal(validateSignup({ ...valid, phone: '1'.repeat(31) }).ok, false);
    assert.equal(validateSignup({ ...valid, email: `${'a'.repeat(194)}@b.co` }).ok, true);
    assert.equal(validateSignup({ ...valid, email: `${'a'.repeat(196)}@b.co` }).ok, false);
  });

  it('1f7ee0f: email: "nope" and other malformed addresses are rejected', () => {
    for (const email of ['nope', 'a@b', 'a b@c.co', '@b.co', 'a@@b.co', 'a@b .co', 'a@.']) {
      assert.match(failure({ ...valid, email }), /valid email/i, email);
    }
  });
});
