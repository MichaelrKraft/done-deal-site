/**
 * Fetches the free-deal "remaining" count from a count endpoint.
 * Returns null on network failure, non-OK status or a malformed body, so callers can keep
 * the last known value instead of rendering a wrong or blank number.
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
