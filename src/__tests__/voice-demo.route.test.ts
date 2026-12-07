import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { POST } from '@/app/api/voice-demo/route';
import { nextRawRequest, uniqueIp } from './helpers/http';

const ENDPOINT = 'http://localhost/api/voice-demo';
const API_KEY = 'test-gemini-key-abc';
const HOUR = 60 * 60 * 1000;
const PCM = Buffer.from([1, 2, 3, 4]);

const fetchMock = vi.fn<typeof fetch>();
let errorSpy: MockInstance<typeof console.error>;
let ip: string;

function call(rawBody: string, headers: Record<string, string> = {}): Promise<Response> {
  return POST(nextRawRequest(ENDPOINT, rawBody, { 'x-forwarded-for': ip, ...headers }));
}

function callWith(text: unknown): Promise<Response> {
  return call(JSON.stringify({ text }));
}

function geminiOk(): Response {
  const inlineData = { data: PCM.toString('base64'), mimeType: 'audio/L16;rate=24000' };
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData }] } }] }), { status: 200 });
}

beforeEach(() => {
  ip = uniqueIp();
  fetchMock.mockImplementation(async () => geminiOk());
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_AI_API_KEY', API_KEY);
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('POST /api/voice-demo: success', () => {
  it('returns the WAV audio with the unchanged headers', async () => {
    const res = await callWith('Hi, I am Reme.');

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/wav');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400');

    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav).toHaveLength(44 + PCM.length);
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.readUInt32LE(4)).toBe(36 + PCM.length);
    expect(wav.toString('ascii', 8, 16)).toBe('WAVEfmt ');
    expect(wav.readUInt16LE(20)).toBe(1);
    expect(wav.readUInt16LE(22)).toBe(1);
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.readUInt16LE(34)).toBe(16);
    expect(wav.toString('ascii', 36, 40)).toBe('data');
    expect(wav.readUInt32LE(40)).toBe(PCM.length);
    expect(wav.subarray(44).equals(PCM)).toBe(true);
  });

  it('sends the trimmed text to Gemini with a timeout signal', async () => {
    await callWith('  Hello there  ');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('generativelanguage.googleapis.com');
    expect(String(url)).toContain(`key=${API_KEY}`);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const sent = JSON.parse(String(init?.body)) as { contents: Array<{ parts: Array<{ text: string }> }> };
    expect(sent.contents[0].parts[0].text).toBe('Hello there');
  });

  it('returns 503 and never calls Gemini when no API key is configured', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    const res = await callWith('Hello');
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/voice-demo: input validation (open paid TTS endpoint)', () => {
  it('returns 400 for invalid JSON and does not call Gemini', async () => {
    const res = await call('{not json');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['empty text', ''],
    ['whitespace-only text', '   '],
    ['missing text', undefined],
    ['non-string text', 123],
  ])('returns 400 for %s and does not call Gemini', async (_label, text) => {
    const res = await callWith(text);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'text is required' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 400 for text over 300 characters but accepts exactly 300', async () => {
    const tooLong = await callWith('a'.repeat(301));
    expect(tooLong.status).toBe(400);
    expect(await tooLong.json()).toEqual({ error: 'text exceeds 300 character limit' });
    expect(fetchMock).not.toHaveBeenCalled();

    expect((await callWith('a'.repeat(300))).status).toBe(200);
  });

  it('returns 400 when the JSON body is not an object', async () => {
    expect((await call('"just text"')).status).toBe(400);
    expect((await call('null')).status).toBe(400);
  });
});

describe('POST /api/voice-demo: rate limits (open paid TTS endpoint)', () => {
  it('allows 10 requests an hour per IP, then returns 429 with Retry-After and skips Gemini', async () => {
    for (let i = 0; i < 10; i += 1) expect((await callWith('Hello')).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(10);

    const limited = await callWith('Hello');
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(Number(limited.headers.get('Retry-After'))).toBeLessThanOrEqual(3600);
    expect(await limited.json()).toEqual({ error: 'Too many requests. Please try again later.' });
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it('counts rejected bad requests against the limit too', async () => {
    for (let i = 0; i < 10; i += 1) expect((await call('{bad')).status).toBe(400);
    expect((await callWith('Hello')).status).toBe(429);
  });

  it('limits each IP separately', async () => {
    for (let i = 0; i < 10; i += 1) await callWith('Hello');
    expect((await callWith('Hello')).status).toBe(429);
    expect((await call(JSON.stringify({ text: 'Hello' }), { 'x-forwarded-for': uniqueIp() })).status).toBe(200);
  });

  it('allows 30 requests a day per IP even when the hourly window has reset', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T00:00:00Z'));

    for (let hour = 0; hour < 3; hour += 1) {
      for (let i = 0; i < 10; i += 1) expect((await call('{bad')).status).toBe(400);
      vi.setSystemTime(Date.now() + HOUR + 60_000);
    }

    const limited = await callWith('Hello');
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(HOUR / 1000);
  });
});

describe('POST /api/voice-demo: upstream failures (no upstream detail is leaked)', () => {
  it('returns a generic 502 and hides the Gemini error text when Gemini answers non-OK', async () => {
    fetchMock.mockImplementation(async () =>
      new Response('{"error":{"message":"API key AIza-SECRET-123 exceeded quota for project 987"}}', { status: 429 }),
    );

    const res = await callWith('Hello');

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'TTS generation failed' });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toMatch(/AIza-SECRET|quota|project 987/);
    expect(errorSpy).toHaveBeenCalledWith('[voice-demo] Gemini TTS non-OK:', 429);
  });

  it('returns 504 when the upstream request times out', async () => {
    fetchMock.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'));
    const res = await callWith('Hello');
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: 'TTS generation failed' });
  });

  it('returns 502 and never echoes the API key when the network call fails', async () => {
    fetchMock.mockRejectedValue(
      new TypeError(`fetch failed: https://generativelanguage.googleapis.com/x?key=${API_KEY}`),
    );
    const res = await callWith('Hello');
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain(API_KEY);
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(API_KEY);
  });

  it('returns 502 when Gemini answers OK but with no audio', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 }));
    const res = await callWith('Hello');
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'No audio in response' });
  });

  it('returns a generic 500 when the upstream body is not JSON', async () => {
    fetchMock.mockImplementation(async () => new Response('<html>gateway page with key=secret</html>', { status: 200 }));
    const res = await callWith('Hello');
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Internal server error' });
  });
});
