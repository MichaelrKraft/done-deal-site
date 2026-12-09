import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

const SITEMAP_PATHS = ['/', '/contact', '/docs', '/privacy', '/terms'];

/** sitemap.xml for the public marketing pages (brokerage /beta pages are unlisted on purpose). */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PATHS.map((path) => ({ url: `${SITE_URL}${path === '/' ? '' : path}` }));
}
