import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Public marketing routes only (beta/yourcastle signup pages are unlisted on purpose). */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/docs', '/contact'].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
  }));
}
