import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  getClientIp,
  MAX_KEYS_PER_STORE,
  pruneIfNeeded,
  rateLimitResponse,
  type Bucket,
} from '@/lib/rate-limit';

function req(headers: Record<string, string>): Request {
  return new Request('http://localhost/x', { headers });
}

describe('getClientIp', () => {
  it('bc8155b: prefers cf-connecting-ip over a client-controlled x-forwarded-for', () => {
    const r = req({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '1.2.3.4, 5.6.7.8' });
    assert.equal(getClientIp(r), '203.0.113.7');
  });

  it('bc8155b: falls back to the first x-forwarded-for entry (local dev), trimmed', () => {
    assert.equal(getClientIp(req({ 'x-forwarded-for': '  1.2.3.4 , 5.6.7.8' })), '1.2.3.4');
  });

  it('falls back to x-real-ip, then to "unknown"', () => {
    assert.equal(getClientIp(req({ 'x-real-ip': ' 9.9.9.9 ' })), '9.9.9.9');
    assert.equal(getClientIp(req({})), 'unknown');
  });
});

describe('checkRateLimit', () => {
  it('bc8155b: rate limit ignores spoofed x-forwarded-for (21st request from one cf IP is blocked)', () => {
    const results = Array.from({ length: 21 }, (_, i) =>
      checkRateLimit('spoof', getClientIp(req({ 'cf-connecting-ip': '203.0.113.50', 'x-forwarded-for': `10.0.0.${i}` })), 20, 60_000),
    );
    assert.equal(results.slice(0, 20).every((r) => r.allowed), true);
    assert.equal(results[20].allowed, false);
  });

  it('counts down remaining and blocks after the limit', () => {
    const key = 'count-down';
    assert.deepEqual(
      [1, 2, 3, 4].map(() => checkRateLimit('basic', key, 3, 60_000)).map((r) => [r.allowed, r.remaining]),
      [[true, 2], [true, 1], [true, 0], [false, 0]],
    );
  });

  it('keeps separate buckets per store name and per key', () => {
    checkRateLimit('store-a', 'k', 1, 60_000);
    assert.equal(checkRateLimit('store-a', 'k', 1, 60_000).allowed, false);
    assert.equal(checkRateLimit('store-b', 'k', 1, 60_000).allowed, true);
    assert.equal(checkRateLimit('store-a', 'other', 1, 60_000).allowed, true);
  });

  it('opens a fresh window once the old one expires', () => {
    mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
    try {
      assert.equal(checkRateLimit('window', 'k', 1, 1000).allowed, true);
      assert.equal(checkRateLimit('window', 'k', 1, 1000).allowed, false);
      mock.timers.tick(1000);
      assert.equal(checkRateLimit('window', 'k', 1, 1000).allowed, true);
    } finally {
      mock.timers.reset();
    }
  });

  it('bc8155b: a flood of distinct live keys cannot grow the store forever (oldest are evicted)', () => {
    const first = 'flood-0';
    for (let i = 0; i < MAX_KEYS_PER_STORE + 100; i += 1) checkRateLimit('flood', `flood-${i}`, 5, 60 * 60_000);
    // Evicted: the oldest key starts over (remaining 4). Not evicted: it would continue (remaining 3).
    assert.equal(checkRateLimit('flood', first, 5, 60 * 60_000).remaining, 4);
    // The newest key survived and keeps counting.
    assert.equal(checkRateLimit('flood', `flood-${MAX_KEYS_PER_STORE + 99}`, 5, 60 * 60_000).remaining, 3);
  });
});

describe('pruneIfNeeded', () => {
  it('does nothing at or under the cap', () => {
    const store = new Map<string, Bucket>([['a', { count: 1, resetAt: Date.now() + 1000 }]]);
    pruneIfNeeded(store, Date.now());
    assert.equal(store.size, 1);
  });

  it('drops expired buckets first, keeping live ones', () => {
    const now = 1_000_000;
    const store = new Map<string, Bucket>();
    for (let i = 0; i < MAX_KEYS_PER_STORE; i += 1) store.set(`old-${i}`, { count: 1, resetAt: now - 1 });
    store.set('live', { count: 1, resetAt: now + 60_000 });
    pruneIfNeeded(store, now);
    assert.deepEqual([...store.keys()], ['live']);
  });

  it('bc8155b: with only live buckets, evicts oldest-inserted down to the cap', () => {
    const now = 1_000_000;
    const store = new Map<string, Bucket>();
    for (let i = 0; i < MAX_KEYS_PER_STORE + 50; i += 1) store.set(`k-${i}`, { count: 1, resetAt: now + 60_000 });
    pruneIfNeeded(store, now);
    assert.equal(store.size, MAX_KEYS_PER_STORE);
    assert.equal(store.has('k-0'), false);
    assert.equal(store.has('k-49'), false);
    assert.equal(store.has('k-50'), true);
    assert.equal(store.has(`k-${MAX_KEYS_PER_STORE + 49}`), true);
  });
});

describe('rateLimitResponse', () => {
  it('returns 429 with Retry-After of at least 1 second and the reset header', async () => {
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() + 90_500 });
    assert.equal(res.status, 429);
    assert.equal(Number(res.headers.get('Retry-After')) >= 90, true);
    assert.equal(res.headers.get('X-RateLimit-Remaining'), '0');
    assert.match(await res.text(), /Too many requests/);
    assert.equal(rateLimitResponse({ allowed: false, remaining: 0, resetAt: 0 }).headers.get('Retry-After'), '1');
  });
});
