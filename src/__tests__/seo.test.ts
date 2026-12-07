import { describe, expect, it } from 'vitest';
import { SITE_URL } from '@/lib/config';
import { metadata as lightMetadata } from '@/app/light/layout';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

describe('sitemap', () => {
  it('lists exactly the public pages, on the production origin', () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      SITE_URL,
      `${SITE_URL}/contact`,
      `${SITE_URL}/yourcastle`,
    ]);
  });

  it('does not list /light (a noindex preview copy of the homepage)', () => {
    expect(sitemap().filter((entry) => entry.url.includes('/light'))).toEqual([]);
  });

  it('does not list API routes or per-brokerage /beta pages', () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.some((url) => url.includes('/api'))).toBe(false);
    expect(urls.some((url) => url.includes('/beta'))).toBe(false);
  });
});

describe('robots', () => {
  it('lets crawlers in but blocks /api/', () => {
    const { rules } = robots();
    const rule = Array.isArray(rules) ? rules[0] : rules;
    expect(rule.userAgent).toBe('*');
    expect(rule.allow).toBe('/');
    expect(rule.disallow).toBe('/api/');
  });

  it('points crawlers at the sitemap on the production origin', () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it('does not disallow the public pages the sitemap lists', () => {
    const { rules } = robots();
    const rule = Array.isArray(rules) ? rules[0] : rules;
    const disallowed = [rule.disallow ?? []].flat();
    for (const entry of sitemap()) {
      const path = new URL(entry.url).pathname;
      expect(disallowed.some((prefix) => path.startsWith(prefix))).toBe(false);
    }
  });
});

describe('/light layout metadata', () => {
  it('tells search engines not to index the page', () => {
    expect(lightMetadata.robots).toEqual({ index: false });
  });
});
