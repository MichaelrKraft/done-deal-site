const ALLOWED_EXACT_ORIGINS = new Set([
  'https://done-deal.co',
  'https://www.done-deal.co',
  'http://localhost:3000',
  'http://localhost:3001',
]);

/**
 * Blocks other websites from spending our Gemini quota through visitors' browsers.
 * A missing Origin (curl, server-to-server) is allowed; per-IP rate limits cover that case.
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
