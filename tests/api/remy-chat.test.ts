import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/remy-chat/route';
import { postJson, spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

const URL_ = 'https://done-deal.test/api/remy-chat';

function chat(body: unknown, headers: Record<string, string> = {}) {
  return POST(postJson(URL_, body, { origin: 'https://done-deal.co', ...headers }));
}

/** History of `entries` messages, each `size` characters long. */
function history(entries: number, size: number) {
  return Array.from({ length: entries }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'h'.repeat(size) }));
}

// Every case here is rejected before Gemini; the no-network guard fails the test otherwise.
describe('POST /api/remy-chat (c27f2da)', () => {
  beforeEach(() => {
    spyConsoleError();
  });

  it('remy-chat: a body over 16 KB returns 413 (c27f2da)', async () => {
    const res = await chat({ userText: 'hi', history: history(10, 2000) }); // ~20 KB
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: 'Request body is too large (max 16384 bytes)' });
  });

  it('remy-chat: a 4001-character history returns 400 (c27f2da)', async () => {
    const res = await chat({ userText: 'hi', history: [...history(4, 1000), { role: 'user', content: 'x' }] });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'history exceeds 4000 character limit' });
  });

  it('remy-chat: a JSON array body returns 400 (c27f2da)', async () => {
    const res = await chat('[]');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Request body must be a JSON object' });
  });

  it('remy-chat: malformed JSON returns 400 (c27f2da)', async () => {
    expect((await chat('{nope')).status).toBe(400);
  });

  it('rejects a disallowed Origin with 403', async () => {
    expect((await chat({ userText: 'hi' }, { origin: 'https://evil.example' })).status).toBe(403);
  });

  it.each([
    [{ userText: 'a'.repeat(501) }, 'userText exceeds 500 character limit'],
    [{ userText: '   ' }, 'userText required'],
    [{ userText: 5 }, 'userText must be a string'],
    [{ userText: 'hi', history: history(21, 1) }, 'history exceeds 20 entries'],
    [{ userText: 'hi', history: [{ role: 'system', content: 'x' }] }, 'history entry malformed'],
    [{ userText: 'hi', history: 'nope' }, 'history must be an array'],
  ])('rejects %j with 400', async (body, error) => {
    const res = await chat(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
  });

  it('allows 10 requests per IP per hour, then returns 429', async () => {
    const statuses: number[] = [];
    // Invalid bodies still count: the limit is checked before the body is read.
    for (let i = 0; i < 11; i++) {
      statuses.push((await chat({ userText: '' }, { 'x-forwarded-for': '198.51.100.20' })).status);
    }
    expect(statuses).toEqual([...Array(10).fill(400), 429]);
  });
});
