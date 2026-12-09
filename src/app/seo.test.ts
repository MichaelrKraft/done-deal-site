import { describe, expect, it, vi } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { SITE_URL } from '@/lib/site';

describe('SITE_URL', () => {
  it('Task 8: defaults to https://done-deal.co and honours NEXT_PUBLIC_SITE_URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', undefined);
    vi.resetModules();
    expect((await import('@/lib/site')).SITE_URL).toBe('https://done-deal.co');

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://staging.example.com');
    vi.resetModules();
    expect((await import('@/lib/site')).SITE_URL).toBe('https://staging.example.com');
  });
});

describe('sitemap', () => {
  it('Task 8: lists the five public pages and no /beta or /api URLs', () => {
    expect(sitemap().map((e) => e.url)).toEqual([
      SITE_URL,
      `${SITE_URL}/contact`,
      `${SITE_URL}/docs`,
      `${SITE_URL}/privacy`,
      `${SITE_URL}/terms`,
    ]);
  });
});

describe('robots', () => {
  it('Task 8: allows the site, disallows /api/ and points at the sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: '/api/' },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });
});
