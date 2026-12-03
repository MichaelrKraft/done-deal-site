const ALLOWED_EXACT_ORIGINS = new Set([
  'https://done-deal.co',
  'https://www.done-deal.co',
  'http://localhost:3000',
  'http://localhost:3001',
]);

/**
 * Origin allowlist for the billable Gemini routes (moved unchanged from /api/remy-chat).
 * A missing Origin is allowed (SSR, curl); the per-IP rate limits are the real guard there.
 */
export function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return true;
  if (ALLOWED_EXACT_ORIGINS.has(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    return host.endsWith('.vercel.app') || host.endsWith('.onrender.com');
  } catch {
    return false;
  }
}
