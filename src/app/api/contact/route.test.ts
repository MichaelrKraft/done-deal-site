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
import { postJson, postRaw } from '@/test/requests';

const URL_ = 'http://localhost/api/contact';
const good = { name: 'Ann Lee', email: 'Ann@Example.com', message: 'Hello there', phone: '', company: '' };

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  send.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}'))));
  scriptQueries();
});

afterAll(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});

describe('POST /api/contact: validation (Task 2)', () => {
  it('bad JSON -> 400; non-object JSON -> 400', async () => {
    expect((await POST(postRaw(URL_, '{oops'))).status).toBe(400);
    expect((await POST(postRaw(URL_, '"a string"'))).status).toBe(400);
  });

  it('non-string name and bad email -> 400, nothing saved', async () => {
    const r1 = await POST(postJson(URL_, { ...good, name: { first: 'Ann' } }));
    expect(r1.status).toBe(400);
    const r2 = await POST(postJson(URL_, { ...good, email: 'not-an-email' }));
    expect(r2.status).toBe(400);
    expect(await r2.json()).toEqual({ error: 'Invalid email format' });
    expect(inserts()).toHaveLength(0);
  });

  it('over-long phone or company -> 400', async () => {
    expect((await POST(postJson(URL_, { ...good, phone: '1'.repeat(31) }))).status).toBe(400);
    expect((await POST(postJson(URL_, { ...good, company: 'c'.repeat(201) }))).status).toBe(400);
  });

  it('honeypot filled -> 200 with no insert, email or Telegram', async () => {
    const res = await POST(postJson(URL_, { ...good, website: 'spam.example' }));
    expect(res.status).toBe(200);
    expect(inserts()).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('6th request from one IP in an hour -> 429', async () => {
    const ip = { 'x-forwarded-for': '203.0.113.70' };
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(postJson(URL_, { name: 1 }, ip))).status);
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });
});

describe('POST /api/contact: save and notify', () => {
  it('happy path -> 200 and saves the normalised submission', async () => {
    scriptQueries({});
    const res = await POST(postJson(URL_, good, { 'x-forwarded-for': '203.0.113.71', 'user-agent': 'vitest' }));
    expect(res.status).toBe(200);
    expect(inserts()[0].insert).toEqual({
      name: 'Ann Lee', email: 'ann@example.com', phone: null, company: null,
      message: 'Hello there', ip: '203.0.113.71', user_agent: 'vitest',
    });
  });

  it('insert error -> 500 and no email', async () => {
    scriptQueries({ error: { code: '42501' } });
    const res = await POST(postJson(URL_, good));
    expect(res.status).toBe(500);
    expect(send).not.toHaveBeenCalled();
  });

  it('Bug fb32bec(c): HTML in name, email and message is escaped in the Resend payload', async () => {
    scriptQueries({});
    await POST(postJson(URL_, {
      ...good,
      name: '<script>x</script>',
      email: 'a"onmouseover="x@evil.co',
      message: 'Hi <b>there</b>',
    }));
    expect(send).toHaveBeenCalledTimes(1);
    const { html, subject } = send.mock.calls[0][0] as { html: string; subject: string };
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).toContain('href="mailto:a&quot;onmouseover=&quot;x@evil.co"');
    expect(html).toContain('Hi &lt;b&gt;there&lt;/b&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>there');
    expect(subject).toBe('New Done Deal contact: <script>x</script>');
  });

  it('Telegram fetch rejects after the insert -> still 200', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('fetch failed'))));
    scriptQueries({});
    expect((await POST(postJson(URL_, good))).status).toBe(200);
  });

  it('no RESEND_API_KEY does not crash the request', async () => {
    vi.stubEnv('RESEND_API_KEY', undefined);
    scriptQueries({});
    expect((await POST(postJson(URL_, good))).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });
});
