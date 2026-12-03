import { describe, expect, it } from 'vitest';
import { isOriginAllowed } from '@/lib/origin';

describe('isOriginAllowed (c27f2da)', () => {
  it('allows a missing Origin (SSR, curl)', () => {
    expect(isOriginAllowed(null)).toBe(true);
    expect(isOriginAllowed('')).toBe(true);
  });

  it.each([
    'https://done-deal.co',
    'https://www.done-deal.co',
    'http://localhost:3000',
    'http://localhost:3001',
    'https://x.onrender.com',
    'https://preview-123.vercel.app',
  ])('allows %s', (origin) => {
    expect(isOriginAllowed(origin)).toBe(true);
  });

  it.each([
    'https://evil.example',
    'https://done-deal.co.evil.example',
    'https://evil-done-deal.co',
    'http://done-deal.co', // exact list is scheme-sensitive
    'https://done-deal.co:8443',
    'http://localhost:3002',
    'https://onrender.com', // bare platform domain, not a subdomain
    'https://vercel.app',
    'https://x.onrender.com.evil.example',
    'https://evilvercel.app',
    'null', // sandboxed iframes and file:// pages send the literal string "null"
    'not a url',
  ])('rejects %s', (origin) => {
    expect(isOriginAllowed(origin)).toBe(false);
  });
});
