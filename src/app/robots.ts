import type { MetadataRoute } from 'next';

/** Allow all crawlers and point them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: 'https://done-deal.co/sitemap.xml',
  };
}
