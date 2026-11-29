import type { MetadataRoute } from 'next';

/** Public marketing routes only. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/contact', '/yourcastle'].map((path) => ({
    url: `https://done-deal.co${path}`,
  }));
}
