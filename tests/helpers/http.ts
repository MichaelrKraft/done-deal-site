import { formatWithOptions } from 'node:util';
import { vi, type Mock } from 'vitest';
import { NextRequest } from 'next/server';

let ipCounter = 0;

/**
 * A client IP no other request has used. Rate-limit buckets are module-level and live for the
 * whole test file, so giving each test its own IP keeps tests order-independent.
 */
export function uniqueIp(): string {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

/** A POST with a JSON (or raw string) body, a fresh X-Forwarded-For and any extra headers. */
export function postJson(url: string, body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': uniqueIp(), ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/** Lets fire-and-forget work (`void sendEmail()`) settle: runs after every queued promise job. */
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/** Silences and records console.error, for checking what (and what not) a route logs. */
export function spyConsoleError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

/**
 * Every argument passed to console.error so far, formatted the way console prints it (objects
 * expanded, not "[object Object]"), for PII checks.
 */
export function loggedText(spy: ReturnType<typeof spyConsoleError>): string {
  return spy.mock.calls.map((args) => formatWithOptions({ depth: 10 }, ...args)).join('\n');
}

/**
 * A fetch mock that answers Telegram sendMessage calls with `response`. Any other URL goes to
 * the no-network guard, which fails the test.
 */
export function mockTelegramFetch(response: () => Promise<Response> = async () => new Response('{"ok":true}')) {
  const guard = globalThis.fetch;
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith('https://api.telegram.org/')) return guard(input, init);
    return response();
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** The JSON body of the n-th fetch call. */
export function fetchBody(fetchMock: Mock<typeof fetch>, n = 0): unknown {
  return JSON.parse(String(fetchMock.mock.calls[n][1]?.body));
}
