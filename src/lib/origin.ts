// Browser-origin allowlist for routes that spend money (Gemini chat/TTS).
// This only stops other websites from calling us from a browser: requests with
// no Origin header (curl, servers) are allowed, so the rate limit is the real guard.

const ALLOWED_EXACT_ORIGINS = new Set([
  'https://done-deal.co',
  'https://www.done-deal.co',
  'http://localhost:3000',
  'http://localhost:3001',
]);

/**
 * Returns true when the request's Origin header may call a metered API route.
 * A missing Origin (same-origin GET, non-browser client) is allowed; preview
 * hosts on *.vercel.app and *.onrender.com are allowed.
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
