import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The route reads env at module load, so set fake values before it is imported.
vi.hoisted(() => {
  process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token';
  process.env.TELEGRAM_CHAT_ID = 'test-chat';
  delete process.env.YOURCASTLE_FREE_DEAL_LIMIT;
});

vi.mock('@/lib/supabase', async () => ({
  supabaseAdmin: (await import('@/test/fake-supabase')).fakeSupabase,
}));

import { POST } from './route';
import { inserts, scriptQueries } from '@/test/fake-supabase';
import { fetchBody, postJson, postRaw } from '@/test/requests';

const URL_ = 'http://localhost/api/yourcastle/signup';
const good = { firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', phone: '555-0100' };
const NO_ROW = { data: null };

beforeEach(() => {
  scriptQueries();
});

afterAll(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});

describe('POST /api/yourcastle/signup (Task 2)', () => {
  it('bad JSON, non-string field and bad email -> 400', async () => {
    expect((await POST(postRaw(URL_, '{'))).status).toBe(400);
    expect((await POST(postJson(URL_, { ...good, phone: 5550100 }))).status).toBe(400);
    expect((await POST(postJson(URL_, { ...good, email: 'nope' }))).status).toBe(400);
    expect(inserts()).toHaveLength(0);
  });

  it('6th request from one IP in an hour -> 429', async () => {
    const ip = { 'x-forwarded-for': '203.0.113.60' };
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(postRaw(URL_, 'bad', ip))).status);
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });

  it('happy path -> 200 with spot number against the default limit of 20', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}'))));
    scriptQueries(NO_ROW, { count: 4 }, {});
    const res = await POST(postJson(URL_, good));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 5, remaining: 15 });
    expect(inserts()[0].insert).toMatchObject({ email: 'ann@example.com', free_deal: true, spot_number: 5 });
  });

  it('Bug fb32bec(d): Telegram fetch rejects AFTER a successful insert -> still 200', async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError('fetch failed')));
    vi.stubGlobal('fetch', fetchMock);
    scriptQueries(NO_ROW, { count: 0 }, {});
    const res = await POST(postJson(URL_, good));
    expect(inserts()).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
  });

  it('Bug fb32bec(e): count query error -> 500 and NO insert', async () => {
    scriptQueries(NO_ROW, { count: null, error: { code: '57014' } });
    expect((await POST(postJson(URL_, good))).status).toBe(500);
    expect(inserts()).toHaveLength(0);
  });

  it('Bug fb32bec(e): duplicate-check error -> 500 and NO insert; existing row -> 409', async () => {
    scriptQueries({ data: null, error: { code: '08006' } });
    expect((await POST(postJson(URL_, good))).status).toBe(500);
    scriptQueries({ data: { id: 'row-1' } });
    expect((await POST(postJson(URL_, good))).status).toBe(409);
    expect(inserts()).toHaveLength(0);
  });

  it('insert error -> 500', async () => {
    scriptQueries(NO_ROW, { count: 0 }, { error: { code: '42501' } });
    expect((await POST(postJson(URL_, good))).status).toBe(500);
  });

  it('Bug fb32bec(c): HTML in the name is escaped in the Telegram text', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{}')));
    vi.stubGlobal('fetch', fetchMock);
    scriptQueries(NO_ROW, { count: 0 }, {});
    await POST(postJson(URL_, { ...good, lastName: '<b>Lee</b>' }));
    const text = String(fetchBody(fetchMock).text);
    expect(text).toContain('Ann &lt;b&gt;Lee&lt;/b&gt;');
    expect(text).not.toContain('<b>Lee</b>');
  });
});
