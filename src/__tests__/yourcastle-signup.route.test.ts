import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { POST } from '@/app/api/yourcastle/signup/route';
import { fakeSupabaseAdmin as db } from './helpers/supabase-fake';
import type { FakeScript } from './helpers/supabase-fake';
import { jsonRequest, rawRequest, telegramPayloads } from './helpers/http';

// The route reads the free-deal limit when it loads, so pin it before the import is evaluated.
vi.hoisted(() => {
  vi.stubEnv('YOURCASTLE_FREE_DEAL_LIMIT', '20');
});

vi.mock('@/lib/supabase', async () => {
  const { fakeSupabaseAdmin } = await import('./helpers/supabase-fake');
  return { supabaseAdmin: fakeSupabaseAdmin, supabase: fakeSupabaseAdmin };
});

const ENDPOINT = 'http://localhost/api/yourcastle/signup';
const GENERIC = { error: 'Something went wrong. Please try again.' };
const BODY = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '303-555-0100' };

const fetchMock = vi.fn<typeof fetch>();
let errorSpy: MockInstance<typeof console.error>;

function happyScript(overrides: FakeScript = {}): FakeScript {
  return {
    'yourcastle_signups:select': { data: [], error: null },
    'yourcastle_signups:count': { count: 5, error: null },
    'yourcastle_signups:insert': { error: null },
    ...overrides,
  };
}

function signup(body: unknown = BODY): Promise<Response> {
  return POST(jsonRequest(ENDPOINT, body));
}

beforeEach(() => {
  db.reset(happyScript());
  fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/yourcastle/signup: success', () => {
  it('saves the row and returns the unchanged success shape for a free-deal spot', async () => {
    const res = await signup({ ...BODY, lastName: '  Lovelace ', email: ' ADA@Example.com ' });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 6, remaining: 14 });
    expect(db.inserts).toEqual([
      {
        table: 'yourcastle_signups',
        row: {
          first_name: 'Ada',
          last_name: 'Lovelace',
          email: 'ada@example.com',
          phone: '303-555-0100',
          brokerage: 'Your Castle Real Estate',
          free_deal: true,
          spot_number: 6,
          source: 'yourcastle-event-2026',
        },
      },
    ]);
  });

  it('gives the 20th spot the last free deal and the 21st a waitlist place', async () => {
    db.reset(happyScript({ 'yourcastle_signups:count': { count: 19, error: null } }));
    expect(await (await signup()).json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 20, remaining: 0 });

    db.reset(happyScript({ 'yourcastle_signups:count': { count: 20, error: null } }));
    expect(await (await signup()).json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });
});

describe('POST /api/yourcastle/signup: request validation', () => {
  it('returns 400 for invalid JSON without touching the database', async () => {
    const res = await POST(rawRequest(ENDPOINT, '{oops'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
    expect(db.queries).toEqual([]);
  });

  it.each([
    ['a missing last name', { ...BODY, lastName: '' }],
    ['a bad email', { ...BODY, email: 'ada@' }],
    ['an over-long phone', { ...BODY, phone: '1'.repeat(31) }],
    ['a null body', null],
  ])('returns 400 for %s without touching the database', async (_label, body) => {
    const res = await signup(body);
    expect(res.status).toBe(400);
    expect(db.queries).toEqual([]);
  });
});

describe('POST /api/yourcastle/signup: database failures never fake a spot', () => {
  it('returns 500 without saving a row when the count query fails (it used to hand out spot #1 free)', async () => {
    db.reset(happyScript({ 'yourcastle_signups:count': { count: null, error: { code: '57014' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC);
    expect(db.inserts).toEqual([]);
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns 500 without saving a row when the count is null with no error', async () => {
    db.reset(happyScript({ 'yourcastle_signups:count': { count: null, error: null } }));
    expect((await signup()).status).toBe(500);
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 and saves nothing when the duplicate check errors', async () => {
    db.reset(happyScript({ 'yourcastle_signups:select': { data: null, error: { code: '57014' } } }));
    expect((await signup()).status).toBe(500);
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 with no Telegram message when the insert fails for another reason', async () => {
    db.reset(happyScript({ 'yourcastle_signups:insert': { error: { code: '42P01' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC);
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });
});

describe('POST /api/yourcastle/signup: duplicate and already-claimed email', () => {
  it('returns 409 when the email already signed up, with no insert and no Telegram message', async () => {
    db.reset(happyScript({ 'yourcastle_signups:select': { data: [{ id: 'row-1' }], error: null } }));
    const res = await signup();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
    expect(db.inserts).toEqual([]);
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns 409 when the unique constraint (23505) rejects a racing duplicate insert', async () => {
    db.reset(happyScript({ 'yourcastle_signups:insert': { error: { code: '23505' } } }));
    const res = await signup();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
  });
});

describe('POST /api/yourcastle/signup: a Telegram failure after the insert never breaks the signup', () => {
  const SUCCESS = { success: true, gotFreeDeal: true, spotNumber: 6, remaining: 14 };

  it('still returns 200 when the Telegram request rejects (it used to 500, then 409 on retry)', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await signup();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(SUCCESS);
    expect(db.inserts).toHaveLength(1);
  });

  it('still returns 200 when Telegram times out or answers with an error status', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'));
    expect((await signup()).status).toBe(200);

    fetchMock.mockImplementationOnce(async () => new Response('{"ok":false}', { status: 429 }));
    expect((await signup()).status).toBe(200);
  });

  it('logs no personal data when the notification fails', async () => {
    fetchMock.mockRejectedValue(new Error('could not notify zelda@example.com'));
    await signup({ ...BODY, firstName: 'Zelda', email: 'zelda@example.com' });
    const logged = JSON.stringify(errorSpy.mock.calls);
    expect(errorSpy).toHaveBeenCalled();
    expect(logged).not.toContain('zelda@example.com');
    expect(logged).not.toContain('Zelda');
  });
});

describe('POST /api/yourcastle/signup: user input in the Telegram HTML (unescaped input bug)', () => {
  it('escapes names, email and phone so Telegram does not parse them as markup', async () => {
    await signup({ ...BODY, firstName: '<b>Ada</b>', lastName: `O'Neil & "Sons"`, phone: '<i>303</i>' });
    const [payload] = telegramPayloads(fetchMock);

    expect(payload.parse_mode).toBe('HTML');
    expect(payload.text).toContain('&lt;b&gt;Ada&lt;/b&gt; O&#39;Neil &amp; &quot;Sons&quot;');
    expect(payload.text).toContain('&lt;i&gt;303&lt;/i&gt;');
    expect(payload.text.replace(/<\/?b>/g, '')).not.toMatch(/[<>]/);
  });

  it('reports the spot and remaining free deals', async () => {
    await signup();
    const [payload] = telegramPayloads(fetchMock);
    expect(payload.text).toContain('Spot #6');
    expect(payload.text).toContain('14 free deals remaining');
  });
});
