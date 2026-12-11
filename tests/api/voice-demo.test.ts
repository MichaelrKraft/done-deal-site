import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { okResponse } from '../helpers';

const URL = 'http://localhost/api/voice-demo';

// Fresh module per test so the route's in-memory rate limiter starts empty.
async function load() {
  vi.resetModules();
  return import('@/app/api/voice-demo/route');
}

function post(body: unknown, ip = '198.51.100.1') {
  return new NextRequest(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const audio = (pcm: Buffer) =>
  okResponse({ candidates: [{ content: { parts: [{ inlineData: { data: pcm.toString('base64'), mimeType: 'audio/L16' } }] } }] });

describe('POST /api/voice-demo', () => {
  it('happy path: wraps Gemini PCM in a WAV header', async () => {
    const pcm = Buffer.from([1, 2, 3, 4]);
    const fetchMock = vi.fn(async () => audio(pcm));
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await load();

    const res = await POST(post({ text: 'Hi, I am Reme.' }));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav.length).toBe(44 + pcm.length);
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.subarray(8, 12).toString()).toBe('WAVE');
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.subarray(44)).toEqual(pcm);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('key=fake-google-key');
    expect(JSON.parse(init.body as string).contents[0].parts[0].text).toBe('Hi, I am Reme.');
  });

  it('returns 503 when no API key is configured', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    const { POST } = await load();
    expect((await POST(post({ text: 'hi' }))).status).toBe(503);
  });

  it.each([
    ['malformed JSON', '{bad', 'Invalid JSON body'],
    ['non-string text', { text: 123 }, 'text is required'],
    ['null body', 'null', 'text is required'],
    ['blank text', { text: '   ' }, 'text is required'],
    ['text over 300 chars', { text: 'a'.repeat(301) }, 'text exceeds 300 character limit'],
  ])('returns 400 for %s without calling Gemini (report bug 4)', async (_label, body, error) => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await load();
    const res = await POST(post(body));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts exactly 300 characters', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => audio(Buffer.from([0, 0]))));
    const { POST } = await load();
    expect((await POST(post({ text: 'a'.repeat(300) }))).status).toBe(200);
  });

  it('rate-limits the 21st request in an hour from one IP', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => audio(Buffer.from([0, 0]))));
    const { POST } = await load();
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await POST(post({ text: 'hi' }))).status);
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
    expect((await POST(post({ text: 'hi' }, '198.51.100.2'))).status).toBe(200);
  });

  it('returns 502 and logs no URL when the fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed https://x?key=fake-google-key'); }));
    const { POST } = await load();
    const res = await POST(post({ text: 'hi' }));
    expect(res.status).toBe(502);
    expect(console.error).toHaveBeenCalledWith('[voice-demo] Gemini TTS request failed:', 'TypeError');
  });

  it('returns 502 on an upstream error status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({}, 500)));
    const { POST } = await load();
    expect((await POST(post({ text: 'hi' }))).status).toBe(502);
  });

  it('returns 502 "No audio in response" for a non-JSON upstream body', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>oops</html>', { status: 200 })));
    const { POST } = await load();
    const res = await POST(post({ text: 'hi' }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'No audio in response' });
  });

  it('passes a timeout signal to fetch', async () => {
    const fetchMock = vi.fn(async () => audio(Buffer.from([0, 0])));
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await load();
    await POST(post({ text: 'hi' }));
    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].signal).toBeInstanceOf(AbortSignal);
  });
});
