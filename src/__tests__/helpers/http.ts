import { NextRequest } from 'next/server';
import type { MockInstance } from 'vitest';

type Headers = Record<string, string>;

/** A POST request whose body is sent exactly as given (use for malformed JSON). */
export function rawRequest(url: string, rawBody: string, headers: Headers = {}): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: rawBody,
  });
}

/** A POST request whose body is `body` serialized as JSON. */
export function jsonRequest(url: string, body: unknown, headers: Headers = {}): Request {
  return rawRequest(url, JSON.stringify(body), headers);
}

/** Same as rawRequest, but a NextRequest for handlers typed with it. */
export function nextRawRequest(url: string, rawBody: string, headers: Headers = {}): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: rawBody,
  });
}

/** Route context for `app/api/beta/[slug]/...` handlers. */
export function slugParams(slug: string): { params: Promise<{ slug: string }> } {
  return { params: Promise.resolve({ slug }) };
}

export type TelegramPayload = { chat_id: string; text: string; parse_mode: string };

/** The Telegram sendMessage payloads a mocked global fetch received. */
export function telegramPayloads(fetchMock: MockInstance<typeof fetch>): TelegramPayload[] {
  return fetchMock.mock.calls
    .filter(([url]) => String(url).startsWith('https://api.telegram.org/'))
    .map(([, init]) => JSON.parse(String(init?.body)) as TelegramPayload);
}

/** Lets fire-and-forget work (void promises) finish before a test ends. */
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

let ipCounter = 0;

/** A unique client IP per call, so in-memory rate-limit buckets never leak between tests. */
export function uniqueIp(): string {
  ipCounter += 1;
  return `10.20.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}
