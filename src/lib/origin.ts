const ALLOWED_EXACT_ORIGINS = new Set([
  'https://done-deal.co',
  'https://www.done-deal.co',
  'http://localhost:3000',
  'http://localhost:3001',
]);

/**
 * Browser-origin allowlist for the Gemini-backed routes (remy-chat, voice-demo).
 * A missing Origin is allowed (same-origin GETs, curl); this blocks other websites, not scripts.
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
