import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

const HOUR = 60 * 60 * 1000;
let storeCounter = 0;

/** A fresh store name per test keeps the module-level buckets from leaking between tests. */
function freshStore(): string {
  storeCounter += 1;
  return `test-store-${storeCounter}`;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-07T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('checkRateLimit', () => {
  it('allows the first call and reports the remaining budget and reset time', () => {
    const result = checkRateLimit(freshStore(), 'ip-a', 3, HOUR);
    expect(result).toEqual({ allowed: true, remaining: 2, resetAt: Date.now() + HOUR });
  });

  it('allows exactly `limit` calls, then blocks with remaining 0', () => {
    const store = freshStore();
    const results = [1, 2, 3, 4, 5].map(() => checkRateLimit(store, 'ip-a', 3, HOUR));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0, 0]);
  });

  it('keeps the original resetAt while blocked, so rejected calls do not extend the window', () => {
    const store = freshStore();
    const first = checkRateLimit(store, 'ip-a', 1, HOUR);
    vi.advanceTimersByTime(10 * 60 * 1000);
    const blocked = checkRateLimit(store, 'ip-a', 1, HOUR);
    expect(blocked.allowed).toBe(false);
    expect(blocked.resetAt).toBe(first.resetAt);
  });

  it('starts a new window once resetAt has passed', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip-a', 1, HOUR);
    expect(checkRateLimit(store, 'ip-a', 1, HOUR).allowed).toBe(false);

    vi.advanceTimersByTime(HOUR - 1);
    expect(checkRateLimit(store, 'ip-a', 1, HOUR).allowed).toBe(false);

    vi.advanceTimersByTime(1);
    const fresh = checkRateLimit(store, 'ip-a', 1, HOUR);
    expect(fresh).toEqual({ allowed: true, remaining: 0, resetAt: Date.now() + HOUR });
  });

  it('tracks each key separately', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip-a', 1, HOUR);
    expect(checkRateLimit(store, 'ip-a', 1, HOUR).allowed).toBe(false);
    expect(checkRateLimit(store, 'ip-b', 1, HOUR).allowed).toBe(true);
  });

  it('tracks each named limiter separately, so an hourly and a daily limit do not share a count', () => {
    const hourly = freshStore();
    const daily = freshStore();
    checkRateLimit(hourly, 'ip-a', 1, HOUR);
    expect(checkRateLimit(hourly, 'ip-a', 1, HOUR).allowed).toBe(false);
    expect(checkRateLimit(daily, 'ip-a', 1, 24 * HOUR).allowed).toBe(true);
  });

  it('never drops a live (unexpired) bucket when it prunes a store past 5000 keys', () => {
    const store = freshStore();
    checkRateLimit(store, 'hot', 1, HOUR);
    expect(checkRateLimit(store, 'hot', 1, HOUR).allowed).toBe(false);

    for (let i = 0; i < 5100; i += 1) checkRateLimit(store, `filler-${i}`, 1, HOUR);

    expect(checkRateLimit(store, 'hot', 1, HOUR).allowed).toBe(false);
  });
});

describe('getClientIp', () => {
  function reqWith(headers: Record<string, string>): Request {
    return new Request('http://localhost/api/x', { headers });
  }

  it('returns the only X-Forwarded-For entry', () => {
    expect(getClientIp(reqWith({ 'x-forwarded-for': '203.0.113.7' }))).toBe('203.0.113.7');
  });

  it('falls back to X-Real-IP when X-Forwarded-For is absent', () => {
    expect(getClientIp(reqWith({ 'x-real-ip': ' 198.51.100.4 ' }))).toBe('198.51.100.4');
  });

  it('returns "unknown" when neither header is present', () => {
    expect(getClientIp(reqWith({}))).toBe('unknown');
  });

  // KNOWN ISSUE, owner decision pending (NIGHTAGENT_REPORT.md, "x-forwarded-for spoofing"):
  // getClientIp trusts the LEFT-most X-Forwarded-For entry, which the client controls, so a
  // caller can send a new random value on every request and get a fresh rate-limit bucket.
  // This asserts the CURRENT behavior. When the proxy chain is confirmed and getClientIp is
  // changed to read a trusted hop, this test should fail and be rewritten on purpose.
  it('KNOWN ISSUE: trusts the client-controlled left-most X-Forwarded-For entry', () => {
    const spoofed = reqWith({ 'x-forwarded-for': '6.6.6.6, 10.0.0.1, 203.0.113.7' });
    expect(getClientIp(spoofed)).toBe('6.6.6.6');
  });
});

describe('rateLimitResponse', () => {
  it('returns 429 with a JSON error body and the retry headers', async () => {
    const resetAt = Date.now() + 90_000;
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt });

    expect(res.status).toBe(429);
    expect(res.headers.get('Content-Type')).toBe('application/json');
    expect(res.headers.get('Retry-After')).toBe('90');
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(res.headers.get('X-RateLimit-Reset')).toBe(String(Math.ceil(resetAt / 1000)));
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });

  it('rounds Retry-After up and never reports less than 1 second', () => {
    expect(rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() + 1_500 }).headers.get('Retry-After')).toBe('2');
    expect(rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() - 5_000 }).headers.get('Retry-After')).toBe('1');
  });
});
