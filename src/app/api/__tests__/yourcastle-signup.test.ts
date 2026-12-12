import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/yourcastle/signup/route';
import { fakeDb, type DbError } from '../../../test-utils/fake-supabase';
import { jsonPost, rawPost, readJson, signupBody, uniqueIp } from '../../../test-utils/http';

vi.mock('@/lib/supabase', async () => {
  const { fakeDb } = await import('../../../test-utils/fake-supabase');
  return { supabaseAdmin: fakeDb.client };
});

const fetchMock = vi.fn();
const URL_ = 'http://localhost/api/yourcastle/signup';

const post = (body: unknown) => POST(jsonPost(URL_, body));
const script = (o: { count?: number | null; countError?: DbError; existing?: unknown[] } = {}) => {
  fakeDb.script('yourcastle_signups.select', { data: o.existing ?? [], error: null });
  fakeDb.script('yourcastle_signups.single', { data: o.existing?.[0] ?? null, error: null }); // pre-fix call shape
  fakeDb.script('yourcastle_signups.count', { count: o.count === undefined ? 4 : o.count, error: o.countError ?? null });
  fakeDb.script('yourcastle_signups.insert', { error: null });
};
const telegramText = () => JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string).text as string;

beforeEach(() => {
  fakeDb.reset();
  script();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/yourcastle/signup', () => {
  it('saves a signup with a free deal while under the limit of 20', async () => {
    const res = await post(signupBody());
    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ success: true, gotFreeDeal: true, spotNumber: 5, remaining: 15 });
    expect(fakeDb.inserts('yourcastle_signups')).toEqual([
      { first_name: 'Ada', last_name: 'Lovelace', email: 'ada@example.com', phone: '303-555-0100', brokerage: 'Your Castle Real Estate', free_deal: true, spot_number: 5, source: 'yourcastle-event-2026' },
    ]);
  });

  it('gives the 20th spot a free deal and the 21st none', async () => {
    script({ count: 19 });
    expect(await readJson(await post(signupBody()))).toMatchObject({ gotFreeDeal: true, spotNumber: 20, remaining: 0 });
    script({ count: 20 });
    expect(await readJson(await post(signupBody({ email: 'b@example.com' })))).toMatchObject({ gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });

  describe('database errors are never treated as "free spot available"', () => {
    it('returns 500 and inserts nothing when the count query errors', async () => {
      script({ count: null, countError: { code: '57014', message: 'statement timeout' } });
      const res = await post(signupBody());
      expect(res.status).toBe(500);
      expect(fakeDb.inserts('yourcastle_signups')).toHaveLength(0);
    });

    it('returns 500 and inserts nothing when count is null without an error', async () => {
      script({ count: null });
      expect((await post(signupBody())).status).toBe(500);
      expect(fakeDb.inserts('yourcastle_signups')).toHaveLength(0);
    });

    it('returns 500, not "no duplicate", when the duplicate check errors', async () => {
      fakeDb.script('yourcastle_signups.select', { data: null, error: { code: '57014', message: 'timeout' } });
      expect((await post(signupBody())).status).toBe(500);
      expect(fakeDb.inserts('yourcastle_signups')).toHaveLength(0);
    });

    it('returns 500 when the insert fails, and does not leak DB details', async () => {
      fakeDb.script('yourcastle_signups.insert', { error: { code: '42501', message: 'permission denied for table' } });
      const res = await post(signupBody());
      expect(res.status).toBe(500);
      expect(JSON.stringify(await readJson(res))).not.toContain('permission denied');
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it('returns 409 for an existing email and for a unique-violation race', async () => {
    script({ existing: [{ id: 'x' }] });
    expect((await post(signupBody())).status).toBe(409);
    script();
    fakeDb.script('yourcastle_signups.insert', { error: { code: '23505', message: 'duplicate key' } });
    expect((await post(signupBody())).status).toBe(409);
  });

  describe('input validation (400, nothing saved)', () => {
    it.each(['{oops', '', 'null', '[]', '"x"'])('rejects body %j', async (raw) => {
      expect((await POST(rawPost(URL_, raw))).status).toBe(400);
      expect(fakeDb.calls).toHaveLength(0);
    });

    it.each([{ firstName: undefined }, { lastName: ' ' }, { email: 'nope' }, { phone: undefined }, { phone: '555\n1' }])(
      'rejects %j',
      async (override) => {
        expect((await post(signupBody(override))).status).toBe(400);
        expect(fakeDb.calls).toHaveLength(0);
      },
    );
  });

  it('returns 429 after 30 requests per 10 minutes from one IP', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 30; i++) {
      expect((await POST(rawPost(URL_, '{bad', { 'x-forwarded-for': ip }))).status).toBe(400);
    }
    const blocked = await POST(rawPost(URL_, '{bad', { 'x-forwarded-for': ip }));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).not.toBeNull();
  });

  describe('a notification failure never turns a saved signup into an error', () => {
    it.each([
      ['network failure', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
      ['HTTP 500', () => fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))],
    ])('Telegram %s: still 200 and saved', async (_label, arrange) => {
      arrange();
      const res = await post(signupBody());
      expect(res.status).toBe(200);
      expect(fakeDb.inserts('yourcastle_signups')).toHaveLength(1);
    });
  });

  it('escapes names and phone in the Telegram message', async () => {
    await post(signupBody({ firstName: '<b>Eve</b>', lastName: '"Q" & <i>X</i>', phone: '<x>1' }));
    const text = telegramText();
    expect(text).toContain('&lt;b&gt;Eve&lt;/b&gt; &quot;Q&quot; &amp; &lt;i&gt;X&lt;/i&gt;');
    expect(text).toContain('&lt;x&gt;1');
    expect(text).not.toMatch(/<(i|x)>/);
  });
});
