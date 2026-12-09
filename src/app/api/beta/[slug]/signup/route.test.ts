import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The route reads the Telegram env at module load, so set fake values before it is imported.
vi.hoisted(() => {
  process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token';
  process.env.TELEGRAM_CHAT_ID = 'test-chat';
});

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  // Mirrors the real SDK: the constructor throws when no API key is given.
  Resend: class {
    emails = { send };
    constructor(key?: string) {
      if (!key) throw new Error('Missing API key');
    }
  },
}));
vi.mock('@/lib/supabase', async () => ({
  supabaseAdmin: (await import('@/test/fake-supabase')).fakeSupabase,
}));

import { POST } from './route';
import { inserts, scriptQueries } from '@/test/fake-supabase';
import { fetchBody, postJson, postRaw } from '@/test/requests';

const URL_ = 'http://localhost/api/beta/acme/signup';
const ctx = { params: Promise.resolve({ slug: 'acme' }) };
const good = { firstName: 'Ann', lastName: 'Lee', email: 'Ann@Example.com', phone: '555-0100' };
const BROKERAGE = { data: { name: 'Acme Realty', free_deal_limit: 20, source_tag: 'acme-2026' } };
const NO_ROW = { data: null };
const telegramOk = () => vi.fn(() => Promise.resolve(new Response('{"ok":true}')));

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  send.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  scriptQueries();
});

afterAll(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});

describe('POST /api/beta/[slug]/signup: validation (Task 2)', () => {
  it('bad JSON -> 400, no database call', async () => {
    const res = await POST(postRaw(URL_, '{not json'), ctx);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });

  it('non-string field -> 400 (was a .trim() crash and a 500)', async () => {
    const res = await POST(postJson(URL_, { ...good, firstName: 42 }), ctx);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'All fields are required' });
  });

  it('bad email -> 400', async () => {
    const res = await POST(postJson(URL_, { ...good, email: 'not-an-email' }), ctx);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid email format' });
  });

  it('6th request from one IP in an hour -> 429', async () => {
    const ip = { 'x-forwarded-for': '203.0.113.50' };
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(postRaw(URL_, 'bad', ip), ctx)).status);
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });
});

describe('POST /api/beta/[slug]/signup: database paths', () => {
  it('happy path -> 200, inserts the normalised row and claims a free deal', async () => {
    vi.stubGlobal('fetch', telegramOk());
    scriptQueries(BROKERAGE, NO_ROW, { count: 3 }, {});
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 4, remaining: 16 });
    expect(inserts()[0].insert).toEqual({
      brokerage_slug: 'acme', first_name: 'Ann', last_name: 'Lee', email: 'ann@example.com',
      phone: '555-0100', free_deal: true, spot_number: 4, source: 'acme-2026',
    });
  });

  it('Bug fb32bec(d): Telegram fetch rejects AFTER a successful insert -> still 200', async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError('fetch failed')));
    vi.stubGlobal('fetch', fetchMock);
    scriptQueries(BROKERAGE, NO_ROW, { count: 0 }, {});
    const res = await POST(postJson(URL_, good), ctx);
    expect(inserts()).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, spotNumber: 1 });
  });

  it('Bug fb32bec(e): count query error -> 500 and NO insert (free deal #1 handed out again)', async () => {
    scriptQueries(BROKERAGE, NO_ROW, { count: null, error: { code: '57014' } });
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(500);
    expect(inserts()).toHaveLength(0);
  });

  it('Bug fb32bec(e): a null count without an error is also 500, never 0', async () => {
    scriptQueries(BROKERAGE, NO_ROW, { count: null });
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(500);
    expect(inserts()).toHaveLength(0);
  });

  it('Bug fb32bec(e): duplicate-check error -> 500 and NO insert', async () => {
    scriptQueries(BROKERAGE, { data: null, error: { code: '08006' } });
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(500);
    expect(inserts()).toHaveLength(0);
  });

  it('brokerage lookup error -> 500; unknown brokerage -> 404', async () => {
    scriptQueries({ data: null, error: { code: '08006' } });
    expect((await POST(postJson(URL_, good), ctx)).status).toBe(500);
    scriptQueries(NO_ROW);
    expect((await POST(postJson(URL_, good), ctx)).status).toBe(404);
  });

  it('existing signup -> 409 without inserting', async () => {
    scriptQueries(BROKERAGE, { data: { id: 'row-1' } });
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(409);
    expect(inserts()).toHaveLength(0);
  });

  it('Bug fb32bec(f): insert error 23505 (concurrent duplicate) -> 409; other insert errors -> 500', async () => {
    scriptQueries(BROKERAGE, NO_ROW, { count: 1 }, { error: { code: '23505' } });
    expect((await POST(postJson(URL_, good), ctx)).status).toBe(409);
    scriptQueries(BROKERAGE, NO_ROW, { count: 1 }, { error: { code: '42501' } });
    expect((await POST(postJson(URL_, good), ctx)).status).toBe(500);
  });

  it('past the free-deal limit -> waitlisted, remaining 0', async () => {
    vi.stubGlobal('fetch', telegramOk());
    scriptQueries(BROKERAGE, NO_ROW, { count: 20 }, {});
    const res = await POST(postJson(URL_, good), ctx);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });
});

describe('POST /api/beta/[slug]/signup: outbound messages', () => {
  it('Bug fb32bec(c): HTML in the name is escaped in the Resend email and the Telegram text', async () => {
    const fetchMock = telegramOk();
    vi.stubGlobal('fetch', fetchMock);
    scriptQueries(BROKERAGE, NO_ROW, { count: 0 }, {});
    const res = await POST(postJson(URL_, { ...good, firstName: '<img src=x onerror=alert(1)>' }), ctx);
    expect(res.status).toBe(200);

    expect(send).toHaveBeenCalledTimes(1);
    const email = send.mock.calls[0][0] as { html: string; to: string[] };
    expect(email.to).toEqual(['ann@example.com']);
    expect(email.html).toContain('Hi &lt;img src=x onerror=alert(1)&gt;,');
    expect(email.html).not.toContain('<img src=x');

    const telegram = fetchBody(fetchMock);
    expect(telegram.parse_mode).toBe('HTML');
    expect(String(telegram.text)).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(String(telegram.text)).not.toContain('<img');
  });

  it('Bug fc060c4: no RESEND_API_KEY does not crash the signup', async () => {
    vi.stubEnv('RESEND_API_KEY', undefined);
    vi.stubGlobal('fetch', telegramOk());
    scriptQueries(BROKERAGE, NO_ROW, { count: 0 }, {});
    const res = await POST(postJson(URL_, good), ctx);
    expect(res.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it('a Resend error result is logged, not thrown', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad' } });
    vi.stubGlobal('fetch', telegramOk());
    scriptQueries(BROKERAGE, NO_ROW, { count: 0 }, {});
    expect((await POST(postJson(URL_, good), ctx)).status).toBe(200);
  });
});
