import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';
import { postJson, postRaw } from '@/test/requests';

const URL_ = 'http://localhost/api/voice-demo';
const ALLOWED = { origin: 'https://done-deal.co' };
const req = (r: Request) => new NextRequest(r);

function geminiAudio(): Response {
  const pcm = Buffer.from([1, 2, 3, 4]).toString('base64');
  return Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: pcm, mimeType: 'audio/L16' } }] } }] });
}

beforeEach(() => {
  vi.stubEnv('GOOGLE_AI_API_KEY', 'test-gemini-key');
});

describe('POST /api/voice-demo guards (Task 1, bug a73a314)', () => {
  it('disallowed origin -> 403 and Gemini is never called', async () => {
    const res = await POST(req(postJson(URL_, { text: 'hi' }, { origin: 'https://evil.example.com' })));
    expect(res.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('bad JSON -> 400', async () => {
    const res = await POST(req(postRaw(URL_, '{bad', ALLOWED)));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });

  it('non-string, empty and over-500-char text -> 400, Gemini never called', async () => {
    for (const body of [{ text: 42 }, { text: '   ' }, { text: 'x'.repeat(501) }, null]) {
      expect((await POST(req(postJson(URL_, body, ALLOWED)))).status).toBe(400);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('11th request from one IP in an hour -> 429', async () => {
    const headers = { ...ALLOWED, 'x-forwarded-for': '203.0.113.80' };
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await POST(req(postRaw(URL_, 'bad', headers)))).status);
    expect(statuses.slice(0, 10).every((s) => s === 400)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  it('missing GOOGLE_AI_API_KEY -> 503', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', undefined);
    expect((await POST(req(postJson(URL_, { text: 'hi' }, ALLOWED)))).status).toBe(503);
  });
});

describe('POST /api/voice-demo upstream handling (mocked Gemini)', () => {
  it('valid text -> 200 WAV built from the Gemini PCM', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiAudio()));
    vi.stubGlobal('fetch', fetchMock);
    const res = await POST(req(postJson(URL_, { text: '  Hello  ' }, ALLOWED)));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/wav');
    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.length).toBe(44 + 4);
    const init = fetchMock.mock.calls[0] as unknown[];
    expect(JSON.parse(String((init[1] as RequestInit).body)).contents[0].parts[0].text).toBe('Hello');
  });

  it('Gemini timeout -> 504', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(Object.assign(new Error('timed out'), { name: 'TimeoutError' }))));
    expect((await POST(req(postJson(URL_, { text: 'hi' }, ALLOWED)))).status).toBe(504);
  });

  it('Gemini non-OK -> 502; no audio in response -> 502', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('quota', { status: 429 }))));
    expect((await POST(req(postJson(URL_, { text: 'hi' }, ALLOWED)))).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({ candidates: [] }))));
    expect((await POST(req(postJson(URL_, { text: 'hi' }, ALLOWED)))).status).toBe(502);
  });

  it('network error -> 500 from the outer catch', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('fetch failed'))));
    expect((await POST(req(postJson(URL_, { text: 'hi' }, ALLOWED)))).status).toBe(500);
  });
});
