import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

const NOW = new Date('2026-12-02T12:00:00.000Z').getTime();

function reqWith(headers: Record<string, string>): Request {
  return new Request('http://localhost/api/test', { headers });
}

// The limiter keeps module-level state, so every test uses its own store name.
let storeSeq = 0;
function freshStore(): string {
  storeSeq += 1;
  return `test-store-${storeSeq}`;
}

describe('getClientIp', () => {
  it('returns the first address from x-forwarded-for, trimmed', () => {
    expect(getClientIp(reqWith({ 'x-forwarded-for': ' 203.0.113.7 , 10.0.0.1, 10.0.0.2' }))).toBe('203.0.113.7');
  });

  it('handles a single x-forwarded-for address', () => {
    expect(getClientIp(reqWith({ 'x-forwarded-for': '198.51.100.4' }))).toBe('198.51.100.4');
  });

  it('prefers x-forwarded-for over x-real-ip', () => {
    expect(
      getClientIp(reqWith({ 'x-forwarded-for': '198.51.100.4', 'x-real-ip': '192.0.2.1' })),
    ).toBe('198.51.100.4');
  });

  it('returns "unknown" when the first x-forwarded-for entry is empty', () => {
    expect(getClientIp(reqWith({ 'x-forwarded-for': ', 198.51.100.4' }))).toBe('unknown');
  });

  it('falls back to x-real-ip, trimmed', () => {
    expect(getClientIp(reqWith({ 'x-real-ip': '  192.0.2.1  ' }))).toBe('192.0.2.1');
  });

  it('returns "unknown" when no IP headers are present', () => {
    expect(getClientIp(reqWith({}))).toBe('unknown');
  });
});

describe('checkRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows the first request and opens a window', () => {
    expect(checkRateLimit(freshStore(), 'ip-a', 3, 60_000)).toEqual({
      allowed: true,
      remaining: 2,
      resetAt: NOW + 60_000,
    });
  });

  it('counts down remaining, then blocks once the limit is reached', () => {
    const store = freshStore();
    expect(checkRateLimit(store, 'ip-a', 3, 60_000).remaining).toBe(2);
    vi.advanceTimersByTime(1_000);
    expect(checkRateLimit(store, 'ip-a', 3, 60_000)).toEqual({
      allowed: true,
      remaining: 1,
      resetAt: NOW + 60_000,
    });
    expect(checkRateLimit(store, 'ip-a', 3, 60_000).remaining).toBe(0);

    const blocked = checkRateLimit(store, 'ip-a', 3, 60_000);
    expect(blocked).toEqual({ allowed: false, remaining: 0, resetAt: NOW + 60_000 });
  });

  it('does not extend the window while blocked', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip-a', 1, 60_000);
    vi.advanceTimersByTime(30_000);
    expect(checkRateLimit(store, 'ip-a', 1, 60_000).resetAt).toBe(NOW + 60_000);
    vi.advanceTimersByTime(29_999);
    expect(checkRateLimit(store, 'ip-a', 1, 60_000).allowed).toBe(false);
  });

  it('starts a fresh window exactly at resetAt', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip-a', 1, 60_000);
    expect(checkRateLimit(store, 'ip-a', 1, 60_000).allowed).toBe(false);

    vi.advanceTimersByTime(60_000);
    expect(checkRateLimit(store, 'ip-a', 1, 60_000)).toEqual({
      allowed: true,
      remaining: 0,
      resetAt: NOW + 120_000,
    });
  });

  it('tracks keys independently within a store', () => {
    const store = freshStore();
    checkRateLimit(store, 'ip-a', 1, 60_000);
    expect(checkRateLimit(store, 'ip-a', 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit(store, 'ip-b', 1, 60_000).allowed).toBe(true);
  });

  it('tracks the same key independently across store names', () => {
    const storeA = freshStore();
    const storeB = freshStore();
    checkRateLimit(storeA, 'ip-a', 1, 60_000);
    expect(checkRateLimit(storeA, 'ip-a', 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit(storeB, 'ip-a', 1, 60_000).allowed).toBe(true);
  });

  it('keeps working after the store grows past the prune threshold', () => {
    const store = freshStore();
    for (let i = 0; i < 5_001; i += 1) checkRateLimit(store, `ip-${i}`, 1, 1_000);
    vi.advanceTimersByTime(1_000);
    // Expired buckets are pruned when a new one is created; old keys get fresh windows.
    expect(checkRateLimit(store, 'ip-new', 1, 1_000).allowed).toBe(true);
    expect(checkRateLimit(store, 'ip-0', 1, 1_000).allowed).toBe(true);
    expect(checkRateLimit(store, 'ip-0', 1, 1_000).allowed).toBe(false);
  });
});

describe('rateLimitResponse', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a 429 JSON response with rate-limit headers', async () => {
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: NOW + 42_500 });

    expect(res.status).toBe(429);
    expect(res.headers.get('Content-Type')).toBe('application/json');
    expect(res.headers.get('Retry-After')).toBe('43');
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(res.headers.get('X-RateLimit-Reset')).toBe(String(Math.ceil((NOW + 42_500) / 1000)));
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });

  it('never sends a Retry-After below 1 second', () => {
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: NOW - 5_000 });
    expect(res.headers.get('Retry-After')).toBe('1');
  });
});
