/** Shown when a request never reaches the server (offline, DNS, blocked). */
export const NETWORK_ERROR_MESSAGE =
  "We couldn't reach our server. Check your internet connection and try again.";

/**
 * Returns the `error` string from a failed API response's JSON body, or `fallback` when the
 * body is missing, not JSON (e.g. a proxy error page), or has no usable `error` field.
 */
export async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' && data.error) {
      return data.error;
    }
  } catch {
    // Not JSON: use the caller's specific fallback below.
  }
  return fallback;
}

/**
 * Fetches a free-deal counter (`{ remaining: number }`). Returns null on any failure so the
 * caller can keep its last known value: the counter is decorative and must never show a
 * made-up number when the count query failed.
 */
export async function fetchRemaining(url: string): Promise<number | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'remaining' in data && typeof data.remaining === 'number') {
      return data.remaining;
    }
    return null;
  } catch {
    return null;
  }
}
