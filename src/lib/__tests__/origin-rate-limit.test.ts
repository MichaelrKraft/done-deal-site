import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOriginAllowed } from '@/lib/origin';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

describe('isOriginAllowed', () => {
  it.each([
    'https://done-deal.co',
    'https://www.done-deal.co',
    'http://localhost:3000',
    'http://localhost:3001',
    'https://my-preview-abc123.vercel.app',
    'https://done-deal-pr-42.onrender.com',
  ])('allows %s', (origin) => {
    expect(isOriginAllowed(origin)).toBe(true);
  });

  it('allows a missing Origin (same-origin requests, curl)', () => {
    expect(isOriginAllowed(null)).toBe(true);
    expect(isOriginAllowed('')).toBe(true);
  });

  it.each([
    'https://evil.example',
    'https://done-deal.co.evil.example',
    'https://evil.example/done-deal.co',
    'http://done-deal.co',
    'http://localhost:4000',
    'https://notvercel.app',
    'https://vercel.app.evil.example',
    'not a url',
    'null',
  ])('rejects %s', (origin) => {
    expect(isOriginAllowed(origin)).toBe(false);
  });
});

describe('checkRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows up to the limit then blocks, reporting remaining', () => {
    const results = Array.from({ length: 4 }, () => checkRateLimit('t-limit', 'ip', 3, 1000));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
  });

  it('opens a new window after resetAt', () => {
    for (let i = 0; i < 3; i++) checkRateLimit('t-reset', 'ip', 3, 1000);
    expect(checkRateLimit('t-reset', 'ip', 3, 1000).allowed).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(checkRateLimit('t-reset', 'ip', 3, 1000).allowed).toBe(true);
  });

  it('keeps separate buckets per key and per limiter name', () => {
    checkRateLimit('t-a', 'ip1', 1, 1000);
    expect(checkRateLimit('t-a', 'ip1', 1, 1000).allowed).toBe(false);
    expect(checkRateLimit('t-a', 'ip2', 1, 1000).allowed).toBe(true);
    expect(checkRateLimit('t-b', 'ip1', 1, 1000).allowed).toBe(true);
  });
});

describe('getClientIp', () => {
  const req = (headers: Record<string, string>) => new Request('http://localhost/x', { headers });

  it('uses the first x-forwarded-for entry, then x-real-ip, then "unknown"', () => {
    expect(getClientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
    expect(getClientIp(req({ 'x-real-ip': ' 3.3.3.3 ' }))).toBe('3.3.3.3');
    expect(getClientIp(req({}))).toBe('unknown');
  });
});

describe('rateLimitResponse', () => {
  it('is a 429 with Retry-After and a plain-language error', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() + 90_500 });
    vi.useRealTimers();
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('91');
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });
});
