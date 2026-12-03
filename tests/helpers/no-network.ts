/**
 * No-network guard. `.env.local` links to production keys, so no test may ever reach Supabase,
 * Resend, Telegram or Gemini. `installNoNetworkGuard` replaces fetch with a function that throws
 * "unmocked fetch: <url>" and records the URL, so the setup file can fail the test afterwards
 * even when app code swallows the error (the Telegram and email senders never throw by design).
 */
const unmockedFetchUrls: string[] = [];

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

const unmockedFetch: typeof fetch = (input) => {
  const url = requestUrl(input);
  unmockedFetchUrls.push(url);
  throw new Error(`unmocked fetch: ${url}`);
};

/** Points `globalThis.fetch` at the throwing guard. */
export function installNoNetworkGuard() {
  globalThis.fetch = unmockedFetch;
}

/** Returns the URLs that hit the guard since the last call, and forgets them. */
export function takeUnmockedFetchUrls(): string[] {
  return unmockedFetchUrls.splice(0, unmockedFetchUrls.length);
}
