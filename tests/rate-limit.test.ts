import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, getClientIp, rateLimitResponse } from '../src/lib/rate-limit.ts';

test('allows up to the limit, then blocks with remaining 0', () => {
  const name = 'rl-limit';
  assert.deepEqual(
    [1, 2, 3].map(() => checkRateLimit(name, 'ip', 3, 60_000).allowed),
    [true, true, true],
  );
  const blocked = checkRateLimit(name, 'ip', 3, 60_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
});

test('buckets are per key and per limiter name', () => {
  checkRateLimit('rl-a', 'ip1', 1, 60_000);
  assert.equal(checkRateLimit('rl-a', 'ip1', 1, 60_000).allowed, false);
  assert.equal(checkRateLimit('rl-a', 'ip2', 1, 60_000).allowed, true);
  assert.equal(checkRateLimit('rl-b', 'ip1', 1, 60_000).allowed, true);
});

test('window expiry resets the bucket', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000 });
  checkRateLimit('rl-window', 'ip', 1, 1_000);
  assert.equal(checkRateLimit('rl-window', 'ip', 1, 1_000).allowed, false);
  t.mock.timers.tick(1_000);
  assert.equal(checkRateLimit('rl-window', 'ip', 1, 1_000).allowed, true);
});

test('getClientIp prefers first x-forwarded-for, then x-real-ip, else unknown', () => {
  const req = (h: Record<string, string>) => new Request('http://x', { headers: h });
  assert.equal(getClientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' })), '1.1.1.1');
  assert.equal(getClientIp(req({ 'x-real-ip': ' 3.3.3.3 ' })), '3.3.3.3');
  assert.equal(getClientIp(req({})), 'unknown');
});

test('rateLimitResponse is a 429 with Retry-After >= 1', async () => {
  const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() + 5_000 });
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get('Retry-After')) >= 1);
  assert.match((await res.json() as { error: string }).error, /too many requests/i);
});
