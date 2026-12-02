import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/voice-demo/route';
import { jsonResponse, postJson, uniqueIp } from '../helpers/http';

const ENDPOINT = 'http://localhost/api/voice-demo';
const PCM = Buffer.from([1, 2, 3, 4, 5, 6]);
const fetchMock = vi.fn<typeof fetch>();

function audioReply(): Response {
  return jsonResponse({
    candidates: [{ content: { parts: [{ inlineData: { data: PCM.toString('base64'), mimeType: 'audio/L16' } }] } }],
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_AI_API_KEY', 'test-gemini-key');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/voice-demo', () => {
  it('returns WAV audio and sends the key in a header, not the URL', async () => {
    fetchMock.mockResolvedValue(audioReply());

    const res = await POST(postJson(ENDPOINT, { text: 'Hi, I am Reme.' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/wav');

    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.subarray(8, 12).toString()).toBe('WAVE');
    expect(wav.subarray(44)).toEqual(PCM);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain('key=');
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('test-gemini-key');
    expect(JSON.parse(String(init?.body)).contents).toEqual([{ parts: [{ text: 'Hi, I am Reme.' }] }]);
  });

  it('accepts exactly 500 characters', async () => {
    fetchMock.mockResolvedValue(audioReply());
    expect((await POST(postJson(ENDPOINT, { text: 'x'.repeat(500) }))).status).toBe(200);
  });

  // Regression (54e7d25): text of any length was passed to paid TTS.
  it('returns 400 for 501 characters without calling Gemini', async () => {
    const res = await POST(postJson(ENDPOINT, { text: 'x'.repeat(501) }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'text must be 500 characters or fewer' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Regression (54e7d25): invalid JSON threw.
  it('returns 400 for invalid JSON', async () => {
    const res = await POST(postJson(ENDPOINT, '{"text":'));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 400 for missing, blank or non-string text', async () => {
    expect((await POST(postJson(ENDPOINT, {}))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, { text: '   ' }))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, { text: 42 }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 when the API key is not configured', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    expect((await POST(postJson(ENDPOINT, { text: 'hi' }))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Regression (54e7d25): network failures were not caught.
  it('returns 502 when fetch rejects', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await POST(postJson(ENDPOINT, { text: 'hi' }));
    expect(res.status).toBe(502);
    expect(console.error).toHaveBeenCalledWith('[voice-demo] TTS request failed:', 'fetch failed');
  });

  it('returns 502 when Gemini returns an error status', async () => {
    fetchMock.mockResolvedValue(new Response('quota exceeded', { status: 429 }));
    expect((await POST(postJson(ENDPOINT, { text: 'hi' }))).status).toBe(502);
  });

  it('returns 502 when the Gemini reply has no audio', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ candidates: [] }));
    expect((await POST(postJson(ENDPOINT, { text: 'hi' }))).status).toBe(502);
  });

  // Regression (54e7d25): no per-IP limit made this a free TTS proxy.
  it('returns 429 for the 21st request from one IP within an hour', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 20; i += 1) {
      expect((await POST(postJson(ENDPOINT, '{', ip))).status).toBe(400);
    }
    const res = await POST(postJson(ENDPOINT, { text: 'hi' }, ip));
    expect(res.status).toBe(429);
    expect(fetchMock).not.toHaveBeenCalled();
    // Other IPs are unaffected.
    fetchMock.mockResolvedValue(audioReply());
    expect((await POST(postJson(ENDPOINT, { text: 'hi' }))).status).toBe(200);
  });
});
