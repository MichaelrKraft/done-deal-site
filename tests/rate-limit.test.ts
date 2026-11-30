import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, getClientIp } from '../src/lib/rate-limit.ts';

test('allows up to the limit then blocks', () => {
  for (let i = 0; i < 3; i++) assert.equal(checkRateLimit('t1', 'ip', 3, 60_000).allowed, true);
  const blocked = checkRateLimit('t1', 'ip', 3, 60_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
});

test('keys and store names are isolated', () => {
  checkRateLimit('t2', 'a', 1, 60_000);
  assert.equal(checkRateLimit('t2', 'a', 1, 60_000).allowed, false);
  assert.equal(checkRateLimit('t2', 'b', 1, 60_000).allowed, true);
  assert.equal(checkRateLimit('t3', 'a', 1, 60_000).allowed, true);
});

test('window expiry resets the bucket', async () => {
  checkRateLimit('t4', 'ip', 1, 20);
  assert.equal(checkRateLimit('t4', 'ip', 1, 20).allowed, false);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(checkRateLimit('t4', 'ip', 1, 20).allowed, true);
});

test('getClientIp prefers first x-forwarded-for, then x-real-ip, then unknown', () => {
  const req = (h: Record<string, string>) => new Request('http://x', { headers: h });
  assert.equal(getClientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' })), '1.1.1.1');
  assert.equal(getClientIp(req({ 'x-real-ip': '3.3.3.3' })), '3.3.3.3');
  assert.equal(getClientIp(req({})), 'unknown');
});
