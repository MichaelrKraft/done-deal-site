import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, getClientIp } from './rate-limit.ts';

test('allows up to the limit, then blocks, per key', () => {
  const name = 'test-limit';
  assert.equal(checkRateLimit(name, 'a', 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(name, 'a', 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(name, 'a', 2, 60_000).allowed, false);
  assert.equal(checkRateLimit(name, 'b', 2, 60_000).allowed, true);
});

test('stores are independent, so signup and voice-demo limits do not share a bucket', () => {
  assert.equal(checkRateLimit('store-one', 'ip', 1, 60_000).allowed, true);
  assert.equal(checkRateLimit('store-two', 'ip', 1, 60_000).allowed, true);
});

test('getClientIp uses the first x-forwarded-for hop, then x-real-ip, else unknown', () => {
  const req = (h: Record<string, string>) => new Request('http://x', { headers: h });
  assert.equal(getClientIp(req({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' })), '1.2.3.4');
  assert.equal(getClientIp(req({ 'x-real-ip': '9.9.9.9' })), '9.9.9.9');
  assert.equal(getClientIp(req({})), 'unknown');
});
