import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/remy-chat/route';
import { jsonResponse, postJson, uniqueIp } from '../helpers/http';
import { fail, ok, queueTables } from '../helpers/supabase';

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: db }));

const ENDPOINT = 'http://localhost/api/remy-chat';
const CHAT_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const fetchMock = vi.fn<typeof fetch>();

/** Routes the mocked fetch: chat calls get `reply`, TTS calls get a tiny PCM clip. */
function geminiReplies(reply: string): void {
  fetchMock.mockImplementation(async (input) => {
    if (String(input) === CHAT_URL) {
      return jsonResponse({ candidates: [{ content: { parts: [{ text: reply }] } }] });
    }
    return jsonResponse({
      candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from([0, 0]).toString('base64') } }] } }],
    });
  });
}

function chatCall(): { url: string; headers: Headers; body: Record<string, unknown> } {
  const call = fetchMock.mock.calls.find(([input]) => String(input) === CHAT_URL);
  if (!call) throw new Error('no Gemini chat call was made');
  const [input, init] = call;
  return { url: String(input), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) };
}

function systemPrompt(): string {
  const body = chatCall().body as { system_instruction: { parts: Array<{ text: string }> } };
  return body.system_instruction.parts[0].text;
}

beforeEach(() => {
  db.from.mockReset();
  db.rpc.mockReset();
  // Default: knowledge layer not migrated yet (RPC and table both missing).
  db.rpc.mockImplementation(() => fail('Could not find the function public.search_remy_knowledge(n, q)', 'PGRST202'));
  db.from.mockImplementation(() => fail("Could not find the table 'public.remy_knowledge'", 'PGRST205'));
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_AI_API_KEY', 'test-gemini-key');
  vi.stubEnv('REMY_DAILY_LIMIT', '');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/remy-chat', () => {
  it('adds retrieved knowledge to system_instruction', async () => {
    db.rpc.mockImplementation(() => ok([
      { topic: 'onboarding', question: 'How long does setup take?', answer: 'Most agents are up and running within 24 hours.' },
    ]));
    geminiReplies('About a day.');

    const res = await POST(postJson(ENDPOINT, { userText: '  How long does setup take?  ' }));
    expect(res.status).toBe(200);
    expect(db.rpc).toHaveBeenCalledWith('search_remy_knowledge', { q: 'How long does setup take?', n: 4 });
    expect(systemPrompt()).toContain('You are Remy');
    expect(systemPrompt()).toContain(
      'Reference facts (use these when relevant; if the question is not covered, say you\'ll connect them with the team):\n' +
        '- How long does setup take? → Most agents are up and running within 24 hours.',
    );
  });

  it('leaves the prompt without a knowledge block when nothing is found, and still answers', async () => {
    geminiReplies('Happy to help!');

    const res = await POST(postJson(ENDPOINT, { userText: 'Tell me about pricing' }));
    expect(res.status).toBe(200);
    expect(systemPrompt()).toContain('You are Remy');
    expect(systemPrompt()).not.toContain('Reference facts');
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('Tell me about pricing');
  });

  // Regression (ab55573): key moved from the URL to a header; output tokens capped.
  it('sends the key in x-goog-api-key, not the URL, and caps output at 300 tokens', async () => {
    geminiReplies('Hello!');

    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }))).status).toBe(200);
    const { url, headers, body } = chatCall();
    expect(url).not.toContain('key=');
    expect(headers.get('x-goog-api-key')).toBe('test-gemini-key');
    expect(body.generationConfig).toEqual({ maxOutputTokens: 300, thinkingConfig: { thinkingBudget: 0 } });

    for (const [input, init] of fetchMock.mock.calls) {
      expect(String(input)).not.toContain('key=');
      expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('test-gemini-key');
    }
  });

  it('maps history roles to Gemini roles', async () => {
    geminiReplies('Sure.');
    const history = [
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello! How can I help?' },
    ];

    expect((await POST(postJson(ENDPOINT, { userText: 'Pricing?', history }))).status).toBe(200);
    expect(chatCall().body.contents).toEqual([
      { role: 'user', parts: [{ text: 'Hi' }] },
      { role: 'model', parts: [{ text: 'Hello! How can I help?' }] },
      { role: 'user', parts: [{ text: 'Pricing?' }] },
    ]);
  });

  // Regression (ab55573): X-Remy-Text with non-ASCII text must not throw and must round-trip.
  it('percent-encodes a non-ASCII reply in X-Remy-Text so it decodes back exactly', async () => {
    const reply = 'Hi — I’m Remy 🏠';
    geminiReplies(reply);

    const res = await POST(postJson(ENDPOINT, { userText: 'Who are you?' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/wav');
    const header = res.headers.get('X-Remy-Text') ?? '';
    expect(decodeURIComponent(header)).toBe(reply);
  });

  // Regression (ab55573): the header had no length bound.
  it('caps X-Remy-Text at 4000 bytes for a long non-ASCII reply, ending in an ellipsis', async () => {
    geminiReplies('🏠'.repeat(2000));

    const res = await POST(postJson(ENDPOINT, { userText: 'Long answer please' }));
    expect(res.status).toBe(200);
    const header = res.headers.get('X-Remy-Text') ?? '';
    expect(header.length).toBeLessThanOrEqual(4000);
    expect(new TextEncoder().encode(header).length).toBe(header.length);
    const decoded = decodeURIComponent(header);
    expect(decoded.endsWith('…')).toBe(true);
    expect(decoded.slice(0, -1)).toBe('🏠'.repeat((decoded.length - 1) / 2));
  });

  it('replaces a lone surrogate in the reply instead of throwing', async () => {
    geminiReplies('Hi \uD83C there');

    const res = await POST(postJson(ENDPOINT, { userText: 'Hello' }));
    expect(res.status).toBe(200);
    expect(decodeURIComponent(res.headers.get('X-Remy-Text') ?? '')).toBe('Hi � there');
  });

  it('returns 503 when the API key is not configured', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', '');
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 403 for a disallowed origin', async () => {
    const req = new NextRequest(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://evil.example', 'x-forwarded-for': uniqueIp() },
      body: JSON.stringify({ userText: 'Hi' }),
    });
    expect((await POST(req)).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON and invalid bodies without calling Gemini', async () => {
    expect((await POST(postJson(ENDPOINT, '{oops'))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, { userText: '' }))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, { userText: 'x'.repeat(501) }))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi', history: [{ role: 'system', content: 'x' }] }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 502 when Gemini chat fails or replies empty', async () => {
    fetchMock.mockResolvedValue(new Response('bad', { status: 500 }));
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }))).status).toBe(502);

    geminiReplies('');
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }))).status).toBe(502);
  });

  it('returns 504 when the Gemini chat call times out', async () => {
    fetchMock.mockRejectedValue(new DOMException('The operation timed out.', 'TimeoutError'));
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }))).status).toBe(504);
  });

  it('rate-limits the 11th request from one IP within an hour', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 10; i += 1) {
      expect((await POST(postJson(ENDPOINT, '{', ip))).status).toBe(400);
    }
    expect((await POST(postJson(ENDPOINT, { userText: 'Hi' }, ip))).status).toBe(429);
  });

  it('answers without knowledge when the RPC finds nothing and the table read fails', async () => {
    db.rpc.mockImplementation(() => ok([]));
    queueTables(db.from, { remy_knowledge: [fail('canceling statement due to statement timeout', '57014')] });
    geminiReplies('Hello!');

    expect((await POST(postJson(ENDPOINT, { userText: 'setup pricing' }))).status).toBe(200);
    expect(systemPrompt()).not.toContain('Reference facts');
  });
});
