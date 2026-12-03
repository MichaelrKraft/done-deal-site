import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/voice-demo/route';
import { loggedText, postJson, spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

const URL_ = 'https://done-deal.test/api/voice-demo';
const PCM = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
const PROVIDER_SECRET = 'provider-internal-detail-7f3a';

function geminiAudio(pcm = PCM): Response {
  return Response.json({
    candidates: [{ content: { parts: [{ inlineData: { data: pcm.toString('base64'), mimeType: 'audio/L16' } }] } }],
  });
}

/** Mocks the Gemini TTS call. Anything that is not Gemini goes to the no-network guard. */
function mockGemini(response: () => Promise<Response>) {
  const guard = globalThis.fetch;
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    if (!String(input).startsWith('https://generativelanguage.googleapis.com/')) return guard(input, init);
    return response();
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function speak(body: unknown, headers: Record<string, string> = {}) {
  return POST(postJson(URL_, body, { origin: 'https://done-deal.co', ...headers }));
}

describe('POST /api/voice-demo (c27f2da)', () => {
  let consoleError: ReturnType<typeof spyConsoleError>;

  beforeEach(() => {
    consoleError = spyConsoleError();
  });

  it('returns a WAV built from the Gemini PCM', async () => {
    const fetchMock = mockGemini(async () => geminiAudio());
    const res = await speak({ text: 'Hi, I am Reme.' });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav.length).toBe(44 + PCM.length);
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(wav.readUInt32LE(40)).toBe(PCM.length);
    expect(wav.subarray(44)).toEqual(PCM);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('gemini-2.5-flash-preview-tts:generateContent?key=test-gemini-key');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(init?.body)).contents).toEqual([{ parts: [{ text: 'Hi, I am Reme.' }] }]);
  });

  it('voice-demo: a disallowed Origin returns 403 without calling Gemini (c27f2da)', async () => {
    const fetchMock = mockGemini(async () => geminiAudio());
    const res = await speak({ text: 'hi' }, { origin: 'https://evil.example' });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'Forbidden origin' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 when the API key is not configured', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    expect((await speak({ text: 'hi' })).status).toBe(503);
  });

  it('voice-demo: text over 500 characters returns 400 (c27f2da)', async () => {
    const fetchMock = mockGemini(async () => geminiAudio());
    const res = await speak({ text: 'a'.repeat(501) });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'text is required (max 500 characters)' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts exactly 500 characters', async () => {
    mockGemini(async () => geminiAudio());
    expect((await speak({ text: 'a'.repeat(500) })).status).toBe(200);
  });

  it.each([
    ['a number', { text: 42 }, 400],
    ['an empty string', { text: '   ' }, 400],
    ['a missing field', {}, 400],
    ['malformed JSON', '{nope', 400],
    ['a 5 KB body', { text: 'hi', junk: 'x'.repeat(5000) }, 413],
  ])('voice-demo: rejects %s without calling Gemini (c27f2da)', async (_label, body, status) => {
    const fetchMock = mockGemini(async () => geminiAudio());
    expect((await speak(body)).status).toBe(status);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('voice-demo: the 11th request from one IP within an hour returns 429 (c27f2da)', async () => {
    const fetchMock = mockGemini(async () => geminiAudio());
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await speak({ text: `line ${i}` }, { 'x-forwarded-for': '198.51.100.10' })).status);
    }
    expect(statuses).toEqual([...Array(10).fill(200), 429]);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it('voice-demo: a Gemini timeout returns 504 Upstream timeout (c27f2da)', async () => {
    mockGemini(() => Promise.reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError')));
    const res = await speak({ text: 'hi' });
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: 'Upstream timeout' });
  });

  it('voice-demo: a Gemini error returns 502 without leaking the provider body (c27f2da)', async () => {
    mockGemini(async () => Response.json({ error: { message: PROVIDER_SECRET } }, { status: 429 }));
    const res = await speak({ text: 'hi' });
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: 'TTS generation failed' });
    expect(text).not.toContain(PROVIDER_SECRET);
    expect(consoleError).toHaveBeenCalledWith('[voice-demo] Gemini TTS non-OK:', 429);
    expect(loggedText(consoleError)).not.toContain(PROVIDER_SECRET);
  });

  it('voice-demo: a Gemini network error returns a clean 500 (c27f2da)', async () => {
    mockGemini(() => Promise.reject(new TypeError('fetch failed')));
    const res = await speak({ text: 'hi' });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Internal error' });
  });

  it('voice-demo: a Gemini reply with no audio returns 502 (c27f2da)', async () => {
    mockGemini(async () => Response.json({ candidates: [{ content: { parts: [{ text: PROVIDER_SECRET }] } }] }));
    const res = await speak({ text: 'hi' });
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: 'No audio in response' });
    expect(text).not.toContain(PROVIDER_SECRET);
  });

  it('voice-demo: a non-JSON Gemini reply returns a clean 500 (c27f2da)', async () => {
    mockGemini(async () => new Response(`<html>${PROVIDER_SECRET}</html>`));
    const res = await speak({ text: 'hi' });
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain(PROVIDER_SECRET);
  });
});
