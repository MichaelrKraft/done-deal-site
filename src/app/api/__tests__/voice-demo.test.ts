import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/voice-demo/route';
import { jsonPost, rawPost, readJson, uniqueIp } from '../../../test-utils/http';

const fetchMock = vi.fn();
const URL_ = 'http://localhost/api/voice-demo';
const PCM = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);

const geminiAudio = () =>
  Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: PCM.toString('base64'), mimeType: 'audio/L16' } }] } }] });

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => geminiAudio());
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_AI_API_KEY', 'fake-google-key');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/voice-demo', () => {
  it('returns WAV audio for a valid request from an allowed origin', async () => {
    const res = await POST(jsonPost(URL_, { text: 'Hi, I am Remy.' }, { origin: 'https://done-deal.co' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    const wav = Buffer.from(await res.arrayBuffer());
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.subarray(8, 12).toString()).toBe('WAVE');
    expect(wav.length).toBe(44 + PCM.length);
    expect(wav.subarray(44)).toEqual(PCM);
  });

  it('sends exactly the trimmed text to Gemini', async () => {
    await POST(jsonPost(URL_, { text: '  Hello there  ' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(init.body as string).contents[0].parts[0].text).toBe('Hello there');
  });

  it('allows a request with no Origin header (same-origin fetch)', async () => {
    expect((await POST(jsonPost(URL_, { text: 'hi' }))).status).toBe(200);
  });

  describe('origin allowlist (security: was an open Gemini TTS proxy)', () => {
    it.each(['https://evil.example', 'https://done-deal.co.evil.example', 'http://done-deal.co'])(
      'rejects origin %s with 403 and never calls Gemini',
      async (origin) => {
        const res = await POST(jsonPost(URL_, { text: 'hi' }, { origin }));
        expect(res.status).toBe(403);
        expect((await readJson(res)).error).toBe('Forbidden origin');
        expect(fetchMock).not.toHaveBeenCalled();
      },
    );
  });

  describe('length cap (security: was unlimited)', () => {
    it('accepts exactly 300 characters', async () => {
      expect((await POST(jsonPost(URL_, { text: 'a'.repeat(300) }))).status).toBe(200);
    });

    it('rejects 301 characters with 400 and never calls Gemini', async () => {
      const res = await POST(jsonPost(URL_, { text: 'a'.repeat(301) }));
      expect(res.status).toBe(400);
      expect((await readJson(res)).error).toMatch(/max 300/);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([undefined, '', '   ', 42, ['hi'], null])('rejects text %j with 400', async (text) => {
      expect((await POST(jsonPost(URL_, { text }))).status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('rate limit (security: was unlimited)', () => {
    it('allows 20 requests per hour per IP, then 429 with Retry-After, without calling Gemini again', async () => {
      const ip = uniqueIp();
      for (let i = 0; i < 20; i++) {
        const res = await POST(jsonPost(URL_, { text: 'hi' }, { 'x-forwarded-for': ip }));
        expect(res.status).toBe(200);
      }
      const blocked = await POST(jsonPost(URL_, { text: 'hi' }, { 'x-forwarded-for': ip }));
      expect(blocked.status).toBe(429);
      expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
      expect(fetchMock).toHaveBeenCalledTimes(20);

      const otherIp = await POST(jsonPost(URL_, { text: 'hi' }));
      expect(otherIp.status).toBe(200);
    });
  });

  describe('bad input', () => {
    it.each(['{not json', '', 'null', '[]', '"just a string"'])('returns 400 for body %j', async (raw) => {
      const res = await POST(rawPost(URL_, raw));
      expect(res.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('configuration and upstream failures', () => {
    it('returns 503 when the API key is not configured', async () => {
      vi.stubEnv('GOOGLE_AI_API_KEY', '');
      expect((await POST(jsonPost(URL_, { text: 'hi' }))).status).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns 504 when Gemini times out', async () => {
      fetchMock.mockRejectedValue(Object.assign(new Error('timed out'), { name: 'TimeoutError' }));
      const res = await POST(jsonPost(URL_, { text: 'hi' }));
      expect(res.status).toBe(504);
    });

    it('returns 502 for an upstream error without leaking the upstream body or the key', async () => {
      fetchMock.mockResolvedValue(new Response('quota exceeded for key fake-google-key', { status: 429 }));
      const res = await POST(jsonPost(URL_, { text: 'hi' }));
      expect(res.status).toBe(502);
      const text = JSON.stringify(await readJson(res)) + JSON.stringify(vi.mocked(console.error).mock.calls);
      expect(text).not.toContain('quota exceeded');
      expect(text).not.toContain('fake-google-key');
    });

    it('returns 502 when Gemini replies without audio', async () => {
      fetchMock.mockResolvedValue(Response.json({ candidates: [] }));
      expect((await POST(jsonPost(URL_, { text: 'hi' }))).status).toBe(502);
    });

    it('returns 500 (not a crash) when the network call throws unexpectedly', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));
      const res = await POST(jsonPost(URL_, { text: 'hi' }));
      expect(res.status).toBe(500);
      expect((await readJson(res)).error).toBe('Internal error');
    });
  });
});
