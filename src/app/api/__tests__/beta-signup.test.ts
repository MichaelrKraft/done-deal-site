import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/beta/[slug]/signup/route';
import { fakeDb, type DbError } from '../../../test-utils/fake-supabase';
import { jsonPost, rawPost, readJson, signupBody, uniqueIp } from '../../../test-utils/http';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));
vi.mock('resend', () => ({ Resend: class { emails = { send: sendMock }; } }));
vi.mock('@/lib/supabase', async () => {
  const { fakeDb } = await import('../../../test-utils/fake-supabase');
  return { supabaseAdmin: fakeDb.client };
});

const fetchMock = vi.fn();
const URL_ = 'http://localhost/api/beta/acme/signup';
const ctx = { params: Promise.resolve({ slug: 'acme' }) };
const brokerage = { name: 'Acme Realty', free_deal_limit: 3, source_tag: 'acme-tag' };

const post = (body: unknown, headers: Record<string, string> = {}) => POST(jsonPost(URL_, body, headers), ctx);
const script = (o: { count?: number | null; countError?: DbError; brokerageRow?: unknown; existing?: unknown[] } = {}) => {
  fakeDb.script('beta_brokerages.single', { data: o.brokerageRow === undefined ? brokerage : o.brokerageRow, error: null });
  fakeDb.script('beta_signups.select', { data: o.existing ?? [], error: null });
  fakeDb.script('beta_signups.single', { data: o.existing?.[0] ?? null, error: null }); // pre-fix call shape
  fakeDb.script('beta_signups.count', { count: o.count === undefined ? 1 : o.count, error: o.countError ?? null });
  fakeDb.script('beta_signups.insert', { error: null });
};
const errorOf = async (res: Response) => (await readJson(res)).error;
const sentHtml = () => (sendMock.mock.calls[0][0] as { html: string }).html;
const telegramText = () => JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string).text as string;

beforeEach(() => {
  fakeDb.reset();
  script();
  sendMock.mockReset();
  sendMock.mockResolvedValue({ data: { id: 'e1' }, error: null });
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/beta/[slug]/signup', () => {
  it('saves a signup, gives a free deal while under the limit, and reports the spot', async () => {
    const res = await post(signupBody());
    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ success: true, gotFreeDeal: true, spotNumber: 2, remaining: 1 });
    expect(fakeDb.inserts('beta_signups')).toEqual([
      { brokerage_slug: 'acme', first_name: 'Ada', last_name: 'Lovelace', email: 'ada@example.com', phone: '303-555-0100', free_deal: true, spot_number: 2, source: 'acme-tag' },
    ]);
  });

  it('waitlists (no free deal) once the limit is reached', async () => {
    script({ count: 3 });
    const res = await post(signupBody());
    expect(await readJson(res)).toEqual({ success: true, gotFreeDeal: false, spotNumber: 4, remaining: 0 });
    expect(fakeDb.inserts('beta_signups')[0]).toMatchObject({ free_deal: false, spot_number: 4 });
  });

  describe('database errors are never treated as "free spot available"', () => {
    it('returns 500 and inserts nothing when the count query errors', async () => {
      script({ count: null, countError: { code: '57014', message: 'statement timeout' } });
      const res = await post(signupBody());
      expect(res.status).toBe(500);
      expect(fakeDb.inserts('beta_signups')).toHaveLength(0);
      expect(await errorOf(res)).toMatch(/couldn't save/i);
    });

    it('returns 500 and inserts nothing when count is null without an error', async () => {
      script({ count: null });
      expect((await post(signupBody())).status).toBe(500);
      expect(fakeDb.inserts('beta_signups')).toHaveLength(0);
    });

    it('returns 500, not 404, when the brokerage lookup errors', async () => {
      fakeDb.script('beta_brokerages.single', { data: null, error: { code: '08006', message: 'connection failure' } });
      expect((await post(signupBody())).status).toBe(500);
    });

    it('returns 500, not "no duplicate", when the duplicate check errors', async () => {
      fakeDb.script('beta_signups.select', { data: null, error: { code: '57014', message: 'timeout' } });
      const res = await post(signupBody());
      expect(res.status).toBe(500);
      expect(fakeDb.inserts('beta_signups')).toHaveLength(0);
    });

    it('returns 500 when the insert fails, and does not email or notify', async () => {
      fakeDb.script('beta_signups.insert', { error: { code: '42501', message: 'permission denied' } });
      const res = await post(signupBody());
      expect(res.status).toBe(500);
      expect(sendMock).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('does not leak the DB message or row values in the response or logs', async () => {
      script({ countError: { code: 'XX000', message: 'internal boom', details: 'Key (email)=(ada@example.com)' } });
      const res = await post(signupBody());
      expect(JSON.stringify(await readJson(res))).not.toContain('boom');
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('ada@example.com');
    });
  });

  it('returns 404 for an unknown or inactive brokerage', async () => {
    script({ brokerageRow: null });
    expect((await post(signupBody())).status).toBe(404);
  });

  it('returns 409 for an existing email, and for a unique-violation race on insert', async () => {
    script({ existing: [{ id: 'x' }] });
    expect((await post(signupBody())).status).toBe(409);
    expect(fakeDb.inserts('beta_signups')).toHaveLength(0);

    script();
    fakeDb.script('beta_signups.insert', { error: { code: '23505', message: 'duplicate key' } });
    expect((await post(signupBody())).status).toBe(409);
  });

  describe('input validation (400, nothing saved)', () => {
    it.each(['{oops', '', 'null', '[]', '"x"', '12'])('rejects body %j', async (raw) => {
      const res = await POST(rawPost(URL_, raw), ctx);
      expect(res.status).toBe(400);
      expect(fakeDb.calls).toHaveLength(0);
    });

    it.each([
      ['missing first name', { firstName: undefined }],
      ['missing last name', { lastName: '' }],
      ['bad email', { email: 'nope' }],
      ['missing phone', { phone: undefined }],
      ['newline in first name', { firstName: 'Ada\nBcc: x@y.com' }],
      ['oversized first name', { firstName: 'a'.repeat(101) }],
      ['non-string email', { email: { a: 1 } }],
    ])('rejects %s', async (_label, override) => {
      const res = await post(signupBody(override));
      expect(res.status).toBe(400);
      expect(typeof (await errorOf(res))).toBe('string');
      expect(fakeDb.calls).toHaveLength(0);
    });
  });

  it('returns 429 after 30 requests per 10 minutes from one IP', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 30; i++) {
      expect((await POST(rawPost(URL_, '{bad', { 'x-forwarded-for': ip }), ctx)).status).toBe(400);
    }
    const blocked = await POST(rawPost(URL_, '{bad', { 'x-forwarded-for': ip }), ctx);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).not.toBeNull();
    expect(fakeDb.calls).toHaveLength(0);
  });

  describe('a notification failure never turns a saved signup into an error', () => {
    it('Telegram network failure: still 200 and saved', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));
      const res = await post(signupBody());
      expect(res.status).toBe(200);
      expect(fakeDb.inserts('beta_signups')).toHaveLength(1);
    });

    it('Telegram HTTP error: still 200', async () => {
      fetchMock.mockResolvedValue(new Response('{}', { status: 403 }));
      expect((await post(signupBody())).status).toBe(200);
    });

    it('Telegram not configured: still 200', async () => {
      vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
      expect((await post(signupBody())).status).toBe(200);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('Resend returning an error or throwing: still 200', async () => {
      sendMock.mockResolvedValueOnce({ data: null, error: { name: 'validation_error', statusCode: 422, message: 'x' } });
      expect((await post(signupBody())).status).toBe(200);
      sendMock.mockRejectedValueOnce(new Error('down'));
      expect((await post(signupBody())).status).toBe(200);
    });
  });

  describe('HTML escaping (security: firstName went raw into the welcome email)', () => {
    it('escapes firstName and the brokerage name in the email HTML', async () => {
      script({ brokerageRow: { ...brokerage, name: 'Acme <i>Realty</i> & Sons' } });
      const res = await post(signupBody({ firstName: '<img src=x onerror=alert(1)>' }));
      expect(res.status).toBe(200);
      await vi.waitFor(() => expect(sendMock).toHaveBeenCalledTimes(1));
      const html = sentHtml();
      expect(html).not.toContain('<img src=x');
      expect(html).toContain('Hi &lt;img src=x onerror=alert(1)&gt;,');
      expect(html).not.toContain('<i>Realty</i>');
      expect(html).toContain('Acme &lt;i&gt;Realty&lt;/i&gt; &amp; Sons');
      expect(sendMock.mock.calls[0][0]).toMatchObject({ to: ['ada@example.com'] });
    });

    it('escapes names, brokerage and phone in the Telegram message', async () => {
      script({ brokerageRow: { ...brokerage, name: '<b>Evil</b>' } });
      await post(signupBody({ firstName: '<u>A</u>', lastName: 'O\'Neil & <s>Co</s>', phone: '<x>1' }));
      const text = telegramText();
      expect(text).toContain('&lt;b&gt;Evil&lt;/b&gt;');
      expect(text).toContain('&lt;u&gt;A&lt;/u&gt; O&#39;Neil &amp; &lt;s&gt;Co&lt;/s&gt;');
      expect(text).toContain('&lt;x&gt;1');
      expect(text).not.toMatch(/<(u|s|x)>/);
    });
  });
});
