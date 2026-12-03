import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

const HOUR = 60 * 60 * 1000;
const T0 = new Date('2026-12-03T12:00:00Z').getTime();

let storeCounter = 0;
/** Stores are module-level; a fresh store name per test keeps tests independent. */
function freshStore(): string {
  storeCounter += 1;
  return `test-store-${storeCounter}`;
}

describe('checkRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows exactly `limit` requests per window, then blocks', () => {
    const store = freshStore();
    const results = Array.from({ length: 11 }, () => checkRateLimit(store, '1.1.1.1', 10, HOUR));
    expect(results.map((r) => r.allowed)).toEqual([...Array(10).fill(true), false]);
    expect(results.map((r) => r.remaining)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0]);
    expect(results.every((r) => r.resetAt === T0 + HOUR)).toBe(true);
  });

  it('keeps blocking until the window ends, then starts a fresh window', () => {
    const store = freshStore();
    for (let i = 0; i < 3; i++) checkRateLimit(store, 'ip', 3, HOUR);

    vi.setSystemTime(T0 + HOUR - 1);
    expect(checkRateLimit(store, 'ip', 3, HOUR).allowed).toBe(false);

    vi.setSystemTime(T0 + HOUR);
    const fresh = checkRateLimit(store, 'ip', 3, HOUR);
    expect(fresh).toEqual({ allowed: true, remaining: 2, resetAt: T0 + 2 * HOUR });
  });

  it('counts each key separately', () => {
    const store = freshStore();
    checkRateLimit(store, 'a', 1, HOUR);
    expect(checkRateLimit(store, 'a', 1, HOUR).allowed).toBe(false);
    expect(checkRateLimit(store, 'b', 1, HOUR).allowed).toBe(true);
  });

  it('keeps separate stores separate for the same key', () => {
    const one = freshStore();
    const two = freshStore();
    checkRateLimit(one, 'ip', 1, HOUR);
    expect(checkRateLimit(one, 'ip', 1, HOUR).allowed).toBe(false);
    expect(checkRateLimit(two, 'ip', 1, HOUR).allowed).toBe(true);
  });

  it('a blocked request does not extend the window', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip', 1, HOUR);
    vi.setSystemTime(T0 + HOUR / 2);
    expect(checkRateLimit(store, 'ip', 1, HOUR)).toEqual({ allowed: false, remaining: 0, resetAt: T0 + HOUR });
  });

  it('still works after more than 5000 keys (prune path)', () => {
    const store = freshStore();
    for (let i = 0; i < 5001; i++) checkRateLimit(store, `k${i}`, 1, 1000);
    vi.setSystemTime(T0 + 1000);
    // New key triggers a prune of the expired buckets; old keys then start fresh windows.
    expect(checkRateLimit(store, 'new', 1, 1000).allowed).toBe(true);
    expect(checkRateLimit(store, 'k0', 1, 1000).allowed).toBe(true);
    expect(checkRateLimit(store, 'k0', 1, 1000).allowed).toBe(false);
  });
});

describe('getClientIp', () => {
  const req = (headers: Record<string, string>) => new Request('https://x.test/', { headers });

  it('uses the first X-Forwarded-For entry, trimmed', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ' 203.0.113.7 , 10.0.0.1' }))).toBe('203.0.113.7');
  });

  it('falls back to X-Real-IP, then "unknown"', () => {
    expect(getClientIp(req({ 'x-real-ip': ' 203.0.113.8 ' }))).toBe('203.0.113.8');
    expect(getClientIp(req({}))).toBe('unknown');
  });

  it('returns "unknown" for an empty first X-Forwarded-For entry', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ' , 10.0.0.1' }))).toBe('unknown');
  });
});

describe('rateLimitResponse', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns 429 JSON with Retry-After in whole seconds', async () => {
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: T0 + 90_500 });
    expect(res.status).toBe(429);
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(res.headers.get('retry-after')).toBe('91');
    expect(res.headers.get('x-ratelimit-remaining')).toBe('0');
    expect(res.headers.get('x-ratelimit-reset')).toBe(String(Math.ceil((T0 + 90_500) / 1000)));
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });

  it('never sends a Retry-After below 1 second', () => {
    expect(rateLimitResponse({ allowed: false, remaining: 0, resetAt: T0 - 5000 }).headers.get('retry-after')).toBe('1');
  });
});
