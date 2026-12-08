// Importing this file blocks the real network: any fetch() throws unless a test installs a handler.
// Also holds the small request/flush helpers the route tests share.
import { mock } from 'node:test';
import { NextRequest } from 'next/server';

export type FetchCall = { url: string; method: string; body: string | null; signal: AbortSignal | null };
type FetchHandler = (call: FetchCall) => Response | Promise<Response>;

export const fetchCalls: FetchCall[] = [];
let handler: FetchHandler | null = null;

export function stubFetch(h: FetchHandler | null): void {
  handler = h;
}

export function resetNet(): void {
  fetchCalls.length = 0;
  handler = null;
}

globalThis.fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const call: FetchCall = {
    url: input instanceof Request ? input.url : String(input),
    method: init?.method ?? 'GET',
    body: typeof init?.body === 'string' ? init.body : null,
    signal: init?.signal ?? null,
  };
  fetchCalls.push(call);
  if (!handler) throw new Error(`network blocked in tests: ${call.method} ${call.url}`);
  return handler(call);
};

/** Silences and records console.error. Undo with mock.restoreAll() from node:test. */
export function captureConsoleError() {
  return mock.method(console, 'error', () => {});
}

let ipCounter = 0;
/** A fresh client IP per call, so per-IP rate limit buckets never leak between tests. */
export function uniqueIp(): string {
  ipCounter += 1;
  return `10.${Math.floor(ipCounter / 65536) % 256}.${Math.floor(ipCounter / 256) % 256}.${ipCounter % 256}`;
}

type PostOptions = { ip?: string; origin?: string; headers?: Record<string, string>; raw?: boolean };

function init(body: unknown, options: PostOptions): RequestInit {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...options.headers };
  if (options.ip) headers['cf-connecting-ip'] = options.ip;
  if (options.origin) headers.origin = options.origin;
  return { method: 'POST', headers, body: options.raw ? String(body) : JSON.stringify(body) };
}

/** POST request with a JSON body (or the exact text of `body` when `raw` is set, for bad-JSON cases). */
export function post(body: unknown, options: PostOptions = {}): Request {
  return new Request('http://localhost/api/test', init(body, options));
}

export function postNext(body: unknown, options: PostOptions = {}): NextRequest {
  return new NextRequest('http://localhost/api/test', init(body, options) as ConstructorParameters<typeof NextRequest>[1]);
}

/** Lets fire-and-forget work (`void sendEmail()`) finish before assertions run. */
export function flush(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

export async function readJson(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}
