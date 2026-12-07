import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { POST } from '@/app/api/beta/[slug]/signup/route';
import { fakeSupabaseAdmin as db } from './helpers/supabase-fake';
import type { FakeScript } from './helpers/supabase-fake';
import { flushPromises, jsonRequest, rawRequest, slugParams, telegramPayloads } from './helpers/http';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock('@/lib/supabase', async () => {
  const { fakeSupabaseAdmin } = await import('./helpers/supabase-fake');
  return { supabaseAdmin: fakeSupabaseAdmin, supabase: fakeSupabaseAdmin };
});
vi.mock('resend', () => ({ Resend: class { emails = { send: sendMock }; } }));

const ENDPOINT = 'http://localhost/api/beta/acme/signup';
const GENERIC = { error: 'Something went wrong. Please try again.' };
const BODY = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '303-555-0100' };
const BROKERAGE = { name: 'Acme Realty', free_deal_limit: 20, source_tag: 'acme-2026' };

const fetchMock = vi.fn<typeof fetch>();
let errorSpy: MockInstance<typeof console.error>;

function happyScript(overrides: FakeScript = {}): FakeScript {
  return {
    'beta_brokerages:select': { data: BROKERAGE, error: null },
    'beta_signups:select': { data: [], error: null },
    'beta_signups:count': { count: 3, error: null },
    'beta_signups:insert': { error: null },
    ...overrides,
  };
}

function signup(body: unknown = BODY, slug = 'acme'): Promise<Response> {
  return POST(jsonRequest(ENDPOINT, body), slugParams(slug));
}

beforeEach(() => {
  db.reset(happyScript());
  sendMock.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/beta/[slug]/signup: success', () => {
  it('saves the row and returns the unchanged success shape for a free-deal spot', async () => {
    const res = await signup({ ...BODY, firstName: ' Ada ', email: 'ADA@Example.com' });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 4, remaining: 16 });
    expect(db.inserts).toEqual([
      {
        table: 'beta_signups',
        row: {
          brokerage_slug: 'acme',
          first_name: 'Ada',
          last_name: 'Lovelace',
          email: 'ada@example.com',
          phone: '303-555-0100',
          free_deal: true,
          spot_number: 4,
          source: 'acme-2026',
        },
      },
    ]);
  });

  it('gives the last free deal to spot #limit and the waitlist to spot #limit+1', async () => {
    db.reset(happyScript({ 'beta_signups:count': { count: 19, error: null } }));
    const last = await (await signup()).json();
    expect(last).toEqual({ success: true, gotFreeDeal: true, spotNumber: 20, remaining: 0 });

    db.reset(happyScript({ 'beta_signups:count': { count: 20, error: null } }));
    const waitlisted = await (await signup()).json();
    expect(waitlisted).toEqual({ success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });
});

describe('POST /api/beta/[slug]/signup: request validation', () => {
  it('returns 400 for invalid JSON without touching the database', async () => {
    const res = await POST(rawRequest(ENDPOINT, '{not json'), slugParams('acme'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
    expect(db.queries).toEqual([]);
  });

  it.each([
    ['a missing field', { ...BODY, phone: undefined }],
    ['a bad email', { ...BODY, email: 'not-an-email' }],
    ['an over-long name', { ...BODY, firstName: 'a'.repeat(51) }],
    ['a non-object body', 'just a string'],
  ])('returns 400 for %s without touching the database', async (_label, body) => {
    const res = await signup(body);
    expect(res.status).toBe(400);
    expect(db.queries).toEqual([]);
    expect(db.inserts).toEqual([]);
  });
});

describe('POST /api/beta/[slug]/signup: database failures never fake a spot', () => {
  it('returns 404 for an unknown or inactive brokerage and saves nothing', async () => {
    db.reset(happyScript({ 'beta_brokerages:select': { data: null, error: null } }));
    const res = await signup();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Invalid brokerage' });
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 when the brokerage lookup errors and saves nothing', async () => {
    db.reset(happyScript({ 'beta_brokerages:select': { data: null, error: { code: 'PGRST301' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC);
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 when the duplicate check errors and saves nothing', async () => {
    db.reset(happyScript({ 'beta_signups:select': { data: null, error: { code: '57014' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 without saving a row when the count query fails (it used to hand out spot #1 free)', async () => {
    db.reset(happyScript({ 'beta_signups:count': { count: null, error: { code: '57014' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC);
    expect(db.inserts).toEqual([]);
    expect(sendMock).not.toHaveBeenCalled();
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns 500 without saving a row when the count comes back null with no error', async () => {
    db.reset(happyScript({ 'beta_signups:count': { count: null, error: null } }));
    expect((await signup()).status).toBe(500);
    expect(db.inserts).toEqual([]);
  });

  it('returns 500 with no notifications when the insert fails for another reason', async () => {
    db.reset(happyScript({ 'beta_signups:insert': { error: { code: '42P01' } } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(GENERIC);
    expect(sendMock).not.toHaveBeenCalled();
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns a generic 500 and does not leak details when the database client throws', async () => {
    db.reset(happyScript({ 'beta_signups:select': () => { throw new Error('connect ECONNREFUSED 10.0.0.5'); } }));
    const res = await signup();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('ECONNREFUSED');
  });
});

describe('POST /api/beta/[slug]/signup: duplicate and already-claimed email', () => {
  it('returns 409 when the email already signed up for this brokerage, with no insert or notifications', async () => {
    db.reset(happyScript({ 'beta_signups:select': { data: [{ id: 'row-1' }], error: null } }));
    const res = await signup();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
    expect(db.inserts).toEqual([]);
    expect(sendMock).not.toHaveBeenCalled();
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns 409 when the unique constraint (23505) rejects a racing duplicate insert', async () => {
    db.reset(happyScript({ 'beta_signups:insert': { error: { code: '23505' } } }));
    const res = await signup();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/beta/[slug]/signup: a notification failure after the insert never breaks the signup', () => {
  const SUCCESS = { success: true, gotFreeDeal: true, spotNumber: 4, remaining: 16 };

  it('still returns 200 when the Telegram request rejects (it used to 500, then 409 on retry)', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await signup();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(SUCCESS);
    expect(db.inserts).toHaveLength(1);
  });

  it('still returns 200 when the Telegram request times out', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    expect((await signup()).status).toBe(200);
  });

  it('still returns 200 when Telegram answers with an error status', async () => {
    fetchMock.mockImplementation(async () => new Response('{"ok":false}', { status: 502 }));
    const res = await signup();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(SUCCESS);
  });

  it('still returns 200 when Telegram is not configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    const res = await signup();
    expect(res.status).toBe(200);
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('still returns 200 when sending the welcome email rejects', async () => {
    sendMock.mockRejectedValue(new Error('resend is down'));
    const res = await signup();
    await flushPromises();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(SUCCESS);
  });

  it('still returns 200 when Resend returns an error object', async () => {
    sendMock.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad from address' } });
    const res = await signup();
    await flushPromises();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(SUCCESS);
    expect(errorSpy).toHaveBeenCalledWith('[beta-signup] Welcome email rejected:', 'validation_error');
  });

  it('still returns 200 when the email client throws synchronously', async () => {
    sendMock.mockImplementation(() => {
      throw new Error('boom');
    });
    expect((await signup()).status).toBe(200);
  });

});

describe('POST /api/beta/[slug]/signup: logs hold no personal data', () => {
  const PERSON = { firstName: 'Zelda', lastName: 'Zimmer', email: 'zelda@example.com', phone: '720-555-0199' };

  function expectNoPersonalData(): void {
    const logged = JSON.stringify(errorSpy.mock.calls);
    expect(errorSpy).toHaveBeenCalled();
    for (const value of Object.values(PERSON)) expect(logged).not.toContain(value);
  }

  it('logs only the error code when the insert fails', async () => {
    db.reset(happyScript({ 'beta_signups:insert': { error: { code: '42P01' } } }));
    await signup(PERSON);
    expect(errorSpy).toHaveBeenCalledWith('[beta-signup] Insert failed:', '42P01');
    expectNoPersonalData();
  });

  it('logs only the error name when Telegram fails with a message that contains the email', async () => {
    fetchMock.mockRejectedValue(new Error(`failed to notify ${PERSON.email} ${PERSON.phone}`));
    await signup(PERSON);
    expectNoPersonalData();
  });

  it('logs only the error name when the welcome email throws with the email in its message', async () => {
    sendMock.mockRejectedValue(new Error(`cannot deliver to ${PERSON.email}`));
    await signup(PERSON);
    await flushPromises();
    expectNoPersonalData();
  });
});
