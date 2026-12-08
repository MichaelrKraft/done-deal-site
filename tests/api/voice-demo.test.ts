import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { captureConsoleError, fetchCalls, postNext, readJson, resetNet, stubFetch, uniqueIp } from '../helpers/net';
import { POST } from '@/app/api/voice-demo/route';

const TEST_KEY = 'test-google-key';
const geminiAudio = () => Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from([1, 2, 3, 4]).toString('base64'), mimeType: 'audio/L16' } }] } }] });
let errors: ReturnType<typeof captureConsoleError>;

beforeEach(() => {
  process.env.GOOGLE_AI_API_KEY = TEST_KEY;
  errors = captureConsoleError();
});

afterEach(() => {
  delete process.env.GOOGLE_AI_API_KEY;
  resetNet();
  mock.restoreAll();
});

describe('POST /api/voice-demo validation', () => {
  it('returns 503 when the Google key is not configured', async () => {
    delete process.env.GOOGLE_AI_API_KEY;
    assert.equal((await POST(postNext({ text: 'hi' }, { ip: uniqueIp() }))).status, 503);
  });

  it('73ac857: invalid JSON and body null (was an uncaught throw) return 400', async () => {
    assert.equal((await POST(postNext('{oops', { ip: uniqueIp(), raw: true }))).status, 400);
    assert.equal((await POST(postNext(null, { ip: uniqueIp() }))).status, 400);
    assert.equal(fetchCalls.length, 0);
  });

  it('73ac857: missing, empty or non-string text returns 400', async () => {
    for (const body of [{}, { text: '' }, { text: '   ' }, { text: 42 }, { text: ['hi'] }]) {
      assert.equal((await POST(postNext(body, { ip: uniqueIp() }))).status, 400, JSON.stringify(body));
    }
    assert.equal(fetchCalls.length, 0);
  });

  it('73ac857: text over 500 characters (600 chars) returns 400 and never reaches Gemini; exactly 500 is allowed', async () => {
    const tooLong = await POST(postNext({ text: 'a'.repeat(600) }, { ip: uniqueIp() }));
    assert.equal(tooLong.status, 400);
    assert.match(String((await readJson(tooLong)).error), /500/);
    assert.equal(fetchCalls.length, 0);

    stubFetch(geminiAudio);
    assert.equal((await POST(postNext({ text: 'a'.repeat(500) }, { ip: uniqueIp() }))).status, 200);
    assert.equal(fetchCalls.length, 1);
  });
});

describe('POST /api/voice-demo origin and rate limit', () => {
  it('73ac857: a foreign Origin gets 403 and no Gemini call', async () => {
    const res = await POST(postNext({ text: 'hi' }, { ip: uniqueIp(), origin: 'https://evil.example' }));
    assert.equal(res.status, 403);
    assert.equal(fetchCalls.length, 0);
  });

  it('allows the site origin, localhost, and a missing Origin', async () => {
    stubFetch(geminiAudio);
    for (const origin of ['https://done-deal.co', 'http://localhost:3000', undefined]) {
      assert.equal((await POST(postNext({ text: 'hi' }, { ip: uniqueIp(), origin }))).status, 200, String(origin));
    }
  });

  it('73ac857: the 21st request in an hour from one IP gets 429 (20/hour)', async () => {
    stubFetch(geminiAudio);
    const ip = uniqueIp();
    for (let i = 0; i < 20; i += 1) assert.equal((await POST(postNext({ text: 'hi' }, { ip }))).status, 200);
    const res = await POST(postNext({ text: 'hi' }, { ip }));
    assert.equal(res.status, 429);
    assert.ok(res.headers.get('Retry-After'));
    assert.equal(fetchCalls.length, 20);
  });

  it('73ac857 + bc8155b: rotating x-forwarded-for does not escape the 20/hour limit', async () => {
    stubFetch(geminiAudio);
    const ip = uniqueIp();
    let last = 0;
    for (let i = 0; i < 21; i += 1) last = (await POST(postNext({ text: 'hi' }, { ip, headers: { 'x-forwarded-for': `192.0.2.${i}` } }))).status;
    assert.equal(last, 429);
  });
});

describe('POST /api/voice-demo Gemini handling', () => {
  it('returns a WAV (RIFF header + the PCM bytes) and calls Gemini once with a timeout signal', async () => {
    stubFetch(geminiAudio);
    const res = await POST(postNext({ text: '  hello  ' }, { ip: uniqueIp() }));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Content-Type'), 'audio/wav');
    const wav = Buffer.from(await res.arrayBuffer());
    assert.equal(wav.subarray(0, 4).toString(), 'RIFF');
    assert.equal(wav.length, 44 + 4);
    assert.deepEqual([...wav.subarray(44)], [1, 2, 3, 4]);
    assert.equal(fetchCalls.length, 1);
    assert.ok(fetchCalls[0].signal instanceof AbortSignal);
    const sent = JSON.parse(fetchCalls[0].body ?? '') as { contents: Array<{ parts: Array<{ text: string }> }> };
    assert.equal(sent.contents[0].parts[0].text, 'hello');
  });

  it('73ac857: an upstream timeout returns 504', async () => {
    stubFetch(() => {
      throw Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    });
    assert.equal((await POST(postNext({ text: 'hi' }, { ip: uniqueIp() }))).status, 504);
  });

  it('73ac857: an upstream error returns 502 and neither the response nor the log carries the raw Gemini body or the key', async () => {
    stubFetch(() => new Response(`SECRET-UPSTREAM-BODY key=${TEST_KEY}`, { status: 500 }));
    const res = await POST(postNext({ text: 'hi' }, { ip: uniqueIp() }));
    assert.equal(res.status, 502);
    const seen = JSON.stringify([await res.text(), errors.mock.calls.map((c) => c.arguments)]);
    assert.equal(seen.includes('SECRET-UPSTREAM-BODY'), false);
    assert.equal(seen.includes(TEST_KEY), false);
  });

  it('a reply with no audio returns 502', async () => {
    stubFetch(() => Response.json({ candidates: [] }));
    assert.equal((await POST(postNext({ text: 'hi' }, { ip: uniqueIp() }))).status, 502);
  });

  it('73ac857: an unexpected network failure is caught and returns 500, not an unhandled rejection', async () => {
    stubFetch(() => {
      throw new TypeError('fetch failed');
    });
    assert.equal((await POST(postNext({ text: 'hi' }, { ip: uniqueIp() }))).status, 500);
  });
});
