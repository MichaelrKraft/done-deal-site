// Browser-side helpers for the site's form and counter endpoints. No server-only imports.

export const NETWORK_ERROR =
  "Couldn't reach our server. Check your internet connection and try again.";

/** The server's `error` string when the body has one, else a status-specific fallback. */
export function apiErrorMessage(status: number, body: unknown): string {
  if (body && typeof body === 'object') {
    const error = (body as { error?: unknown }).error;
    if (typeof error === 'string' && error.trim()) return error;
  }
  if (status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
  if (status >= 500) return `Our server had a problem (error ${status}). Please try again in a minute.`;
  return `The request was rejected (error ${status}). Please check the form and try again.`;
}

export type PostResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** POSTs JSON and never throws: network failures, non-2xx and non-JSON replies become `{ ok: false, error }`. */
export async function postJson<T>(url: string, payload: unknown): Promise<PostResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON reply (e.g. a proxy error page): fall through to the status-based message.
  }
  if (!res.ok || body === null) return { ok: false, error: apiErrorMessage(res.status, body) };
  return { ok: true, data: body as T };
}

/** Extracts a valid `remaining` count from a count-endpoint body; null when absent or malformed. */
export function parseRemaining(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null;
  const remaining = (body as { remaining?: unknown }).remaining;
  return typeof remaining === 'number' && Number.isFinite(remaining) && remaining >= 0 ? remaining : null;
}

/**
 * Loads the free-deal counter. Returns null ("unknown") on any failure so the UI hides the
 * counter rather than showing a wrong number; the failure is logged, not swallowed.
 */
export async function fetchRemaining(url: string): Promise<number | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`Spot counter unavailable (HTTP ${res.status})`);
      return null;
    }
    return parseRemaining(await res.json());
  } catch (err) {
    console.warn('Spot counter unavailable:', err instanceof Error ? err.message : 'unknown');
    return null;
  }
}
