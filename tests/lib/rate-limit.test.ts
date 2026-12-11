import { describe, expect, it, vi } from 'vitest';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

// The limiter's state is module-level; each test uses its own store name so tests stay independent.
describe('checkRateLimit', () => {
  it('allows up to the limit, then blocks', () => {
    const results = Array.from({ length: 4 }, () => checkRateLimit('rl-limit', 'ip', 3, 60_000));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
  });

  it('tracks keys and store names separately', () => {
    checkRateLimit('rl-keys', 'a', 1, 60_000);
    expect(checkRateLimit('rl-keys', 'a', 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit('rl-keys', 'b', 1, 60_000).allowed).toBe(true);
    expect(checkRateLimit('rl-keys-other', 'a', 1, 60_000).allowed).toBe(true);
  });

  it('opens a fresh window once the old one expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    checkRateLimit('rl-window', 'ip', 1, 1000);
    expect(checkRateLimit('rl-window', 'ip', 1, 1000).allowed).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(checkRateLimit('rl-window', 'ip', 1, 1000).allowed).toBe(true);
  });
});

describe('getClientIp', () => {
  const req = (headers: Record<string, string>) => new Request('http://x.test', { headers });

  it('uses the first X-Forwarded-For entry', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ' 1.1.1.1 , 2.2.2.2' }))).toBe('1.1.1.1');
  });

  it('falls back to X-Real-IP, then "unknown"', () => {
    expect(getClientIp(req({ 'x-real-ip': ' 3.3.3.3 ' }))).toBe('3.3.3.3');
    expect(getClientIp(req({}))).toBe('unknown');
  });

  it('returns "unknown" for an empty first X-Forwarded-For entry', () => {
    expect(getClientIp(req({ 'x-forwarded-for': ' ,2.2.2.2' }))).toBe('unknown');
  });
});

describe('rateLimitResponse', () => {
  it('is a 429 JSON response with Retry-After', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const res = rateLimitResponse({ allowed: false, remaining: 0, resetAt: Date.now() + 30_000 });
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('30');
    expect(await res.json()).toEqual({ error: 'Too many requests. Please try again later.' });
  });
});
