const ALLOWED_ORIGINS = new Set([
  'https://done-deal.co',
  'https://www.done-deal.co',
  'https://done-deal-site.onrender.com',
  'http://localhost:3000',
  'http://localhost:3001',
]);

/**
 * Browser-origin allowlist for the public Gemini routes. A missing Origin header is allowed
 * (non-browser callers); the per-IP rate limit is what bounds those.
 */
export function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return true;
  return ALLOWED_ORIGINS.has(origin);
}
