import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

const HOUR = 60 * 60 * 1000;
let storeSeq = 0;
// The limiter is module-level state, so every test uses its own store name.
const freshStore = () => `test-store-${++storeSeq}`;

afterEach(() => {
  vi.useRealTimers();
});

describe('checkRateLimit', () => {
  it('Task 2: allows `limit` requests, then blocks the next one', () => {
    const store = freshStore();
    const results = Array.from({ length: 6 }, () => checkRateLimit(store, '1.1.1.1', 5, HOUR));
    expect(results.slice(0, 5).every((r) => r.allowed)).toBe(true);
    expect(results.map((r) => r.remaining)).toEqual([4, 3, 2, 1, 0, 0]);
    expect(results[5].allowed).toBe(false);
  });

  it('Task 2: keys are independent per IP and per store', () => {
    const store = freshStore();
    for (let i = 0; i < 5; i++) checkRateLimit(store, '1.1.1.1', 5, HOUR);
    expect(checkRateLimit(store, '1.1.1.1', 5, HOUR).allowed).toBe(false);
    expect(checkRateLimit(store, '2.2.2.2', 5, HOUR).allowed).toBe(true);
    expect(checkRateLimit(freshStore(), '1.1.1.1', 5, HOUR).allowed).toBe(true);
  });

  it('Task 2: the window resets after windowMs (fake timers)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T00:00:00Z'));
    const store = freshStore();
    for (let i = 0; i < 5; i++) checkRateLimit(store, 'ip', 5, HOUR);
    expect(checkRateLimit(store, 'ip', 5, HOUR).allowed).toBe(false);

    vi.advanceTimersByTime(HOUR - 1);
    expect(checkRateLimit(store, 'ip', 5, HOUR).allowed).toBe(false);

    vi.advanceTimersByTime(1);
    const after = checkRateLimit(store, 'ip', 5, HOUR);
    expect(after.allowed).toBe(true);
    expect(after.remaining).toBe(4);
    expect(after.resetAt).toBe(Date.now() + HOUR);
  });
});

describe('rateLimitResponse', () => {
  it('Task 2: returns 429 with Retry-After and rate-limit headers', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T00:00:00Z'));
    const resetAt = Date.now() + 90_500;
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt });
    expect(res.status).toBe(429);
    expect(res.headers.get('Content-Type')).toBe('application/json');
    expect(res.headers.get('Retry-After')).toBe('91');
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(res.headers.get('X-RateLimit-Reset')).toBe(String(Math.ceil(resetAt / 1000)));
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });

  it('Task 2: Retry-After is at least 1 second when the window already passed', () => {
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() - 5000 });
    expect(res.headers.get('Retry-After')).toBe('1');
  });
});

describe('getClientIp', () => {
  const req = (headers: Record<string, string>) => new Request('http://x.test/', { headers });

  it('uses the first X-Forwarded-For entry', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ' 9.9.9.9 , 10.0.0.1' }))).toBe('9.9.9.9');
  });

  it('falls back to X-Real-IP, then "unknown"', () => {
    expect(getClientIp(req({ 'x-real-ip': ' 8.8.8.8 ' }))).toBe('8.8.8.8');
    expect(getClientIp(req({}))).toBe('unknown');
  });

  it('returns "unknown" for an empty first X-Forwarded-For entry', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ', 10.0.0.1' }))).toBe('unknown');
  });
});
