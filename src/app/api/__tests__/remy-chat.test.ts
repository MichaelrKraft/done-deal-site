import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/remy-chat/route';
import { MAX_HISTORY_CHARS, MAX_HISTORY_ENTRIES, MAX_USER_TEXT, trimHistory, type RemyMessage } from '@/lib/remy';
import { jsonPost, rawPost, readJson, uniqueIp } from '../../../test-utils/http';

const fetchMock = vi.fn();
const URL_ = 'http://localhost/api/remy-chat';
const history = (n: number, len: number): RemyMessage[] =>
  Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(len) }));

beforeEach(() => {
  fetchMock.mockReset();
  let call = 0;
  fetchMock.mockImplementation(async () => {
    call += 1;
    return call % 2
      ? Response.json({ candidates: [{ content: { parts: [{ text: `Hello there ${Math.random()}` }] } }] })
      : Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from([1, 2]).toString('base64') } }] } }] });
  });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_AI_API_KEY', 'fake-google-key');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/remy-chat', () => {
  it('returns WAV audio and the reply text for a valid question', async () => {
    const res = await POST(jsonPost(URL_, { userText: 'What does it cost?', history: [] }));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    expect(decodeURIComponent(res.headers.get('x-remy-text') ?? '')).toMatch(/^Hello there/);
  });

  it('accepts the exact history the client sends after trimHistory, however long the chat ran', async () => {
    const longChat = history(60, 400);
    const res = await POST(jsonPost(URL_, { userText: 'ok', history: trimHistory(longChat) }));
    expect(res.status).toBe(200);
  });

  it('would reject that same untrimmed chat (the server limits trimHistory exists to respect)', async () => {
    const res = await POST(jsonPost(URL_, { userText: 'ok', history: history(60, 400) }));
    expect(res.status).toBe(400);
  });

  it('rejects a disallowed origin with 403 before calling Gemini', async () => {
    const res = await POST(jsonPost(URL_, { userText: 'hi' }, { origin: 'https://evil.example' }));
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 without an API key', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    expect((await POST(jsonPost(URL_, { userText: 'hi' }))).status).toBe(503);
  });

  it.each([
    ['bad JSON', rawPost(URL_, '{oops')],
    ['no body fields', jsonPost(URL_, {})],
    ['blank userText', jsonPost(URL_, { userText: '   ' })],
    ['non-string userText', jsonPost(URL_, { userText: 7 })],
    [`userText over ${MAX_USER_TEXT}`, jsonPost(URL_, { userText: 'a'.repeat(MAX_USER_TEXT + 1) })],
    ['history not an array', jsonPost(URL_, { userText: 'hi', history: 'x' })],
    [`history over ${MAX_HISTORY_ENTRIES} entries`, jsonPost(URL_, { userText: 'hi', history: history(MAX_HISTORY_ENTRIES + 1, 1) })],
    [`history over ${MAX_HISTORY_CHARS} chars`, jsonPost(URL_, { userText: 'hi', history: history(2, MAX_HISTORY_CHARS) })],
    ['malformed history entry', jsonPost(URL_, { userText: 'hi', history: [{ role: 'system', content: 'x' }] })],
  ])('returns 400 for %s', async (_label, req) => {
    expect((await POST(req)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 429 after 10 questions per hour from one IP', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 10; i++) {
      expect((await POST(jsonPost(URL_, { userText: `q${i}` }, { 'x-forwarded-for': ip }))).status).toBe(200);
    }
    const blocked = await POST(jsonPost(URL_, { userText: 'q' }, { 'x-forwarded-for': ip }));
    expect(blocked.status).toBe(429);
    expect((await readJson(blocked)).error).toBeTruthy();
  });

  it('returns 502 when Gemini chat fails', async () => {
    fetchMock.mockImplementation(async () => new Response('x', { status: 500 }));
    expect((await POST(jsonPost(URL_, { userText: 'hi' }))).status).toBe(502);
  });
});
