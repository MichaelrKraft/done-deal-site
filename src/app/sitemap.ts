import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';

/**
 * Public pages for search engines. /beta/[slug] pages are left out because their
 * slugs live in the beta_brokerages table, and /light is a noindex preview page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/contact', '/yourcastle'].map((path) => ({ url: `${SITE_URL}${path}` }));
}
