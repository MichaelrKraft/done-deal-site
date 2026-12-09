import { describe, expect, it } from 'vitest';
import { isOriginAllowed } from '@/lib/origin';

describe('isOriginAllowed', () => {
  it('Task 1: a missing Origin is allowed (non-browser clients)', () => {
    expect(isOriginAllowed(null)).toBe(true);
  });

  it('Task 1: production and local origins are allowed', () => {
    for (const o of ['https://done-deal.co', 'https://www.done-deal.co', 'http://localhost:3000', 'http://localhost:3001']) {
      expect(isOriginAllowed(o)).toBe(true);
    }
  });

  it('Task 1: preview hosts on onrender.com and vercel.app are allowed', () => {
    expect(isOriginAllowed('https://x.onrender.com')).toBe(true);
    expect(isOriginAllowed('https://x.vercel.app')).toBe(true);
  });

  it('Task 1: foreign and look-alike origins are rejected', () => {
    for (const o of [
      'https://evil.example.com',
      'https://done-deal.co.evil.com',
      'https://evil-onrender.com',
      'http://done-deal.co',
      'http://localhost:3111',
    ]) {
      expect(isOriginAllowed(o)).toBe(false);
    }
  });

  it('Task 1: an unparseable Origin is rejected', () => {
    expect(isOriginAllowed('not a url')).toBe(false);
  });
});
