import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { captureConsoleError, fetchCalls, flush, post, readJson, resetNet, stubFetch, uniqueIp } from '../helpers/net';
import { fakeDb, type DbCall, type DbResult } from '../helpers/supabase-stub';
import { resendState } from '../helpers/resend-stub';
import { POST } from '@/app/api/beta/[slug]/signup/route';

const good = { firstName: 'Jane', lastName: 'Doe', email: 'Jane@Example.com', phone: '555-0100' };
const params = { params: Promise.resolve({ slug: 'acme' }) };
const inserts = () => fakeDb.calls.filter((c: DbCall) => c.op === 'insert');
let errors: ReturnType<typeof captureConsoleError>;

/** Fake database: one active brokerage with `limit` free deals and `count` signups so far. */
function dbWith(opts: { limit?: number; count?: number | null; brokerageName?: string; override?: (c: DbCall) => DbResult | undefined }) {
  const { limit = 5, count = 0, brokerageName = 'Acme Realty', override } = opts;
  fakeDb.respond = (c) => {
    const custom = override?.(c);
    if (custom) return custom;
    if (c.table === 'beta_brokerages') return { data: { name: brokerageName, free_deal_limit: limit, source_tag: 'acme-event' } };
    if (c.table === 'beta_signups' && c.op === 'insert') return {};
    if (c.table === 'beta_signups' && c.head) return { count };
    return { data: null };
  };
}

beforeEach(() => {
  process.env.RESEND_API_KEY = 'test-key';
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  errors = captureConsoleError();
  dbWith({});
});

afterEach(() => {
  fakeDb.reset();
  resendState.reset();
  resetNet();
  mock.restoreAll();
});

describe('POST /api/beta/[slug]/signup validation', () => {
  it('1f7ee0f: invalid JSON returns 400 before touching the database', async () => {
    const res = await POST(post('{oops', { ip: uniqueIp(), raw: true }), params);
    assert.equal(res.status, 400);
    assert.equal(fakeDb.calls.length, 0);
  });

  it('1f7ee0f: firstName: 123 returns 400 (was a 500) and email "nope" is rejected (was accepted)', async () => {
    const wrongType = await POST(post({ ...good, firstName: 123 }, { ip: uniqueIp() }), params);
    const badEmail = await POST(post({ ...good, email: 'nope' }, { ip: uniqueIp() }), params);
    assert.equal(wrongType.status, 400);
    assert.equal(badEmail.status, 400);
    assert.equal(fakeDb.calls.length, 0);
  });

  it('1f7ee0f: non-object bodies and oversize fields return 400 with no database call', async () => {
    for (const body of [null, [], 'x', { ...good, firstName: 'a'.repeat(101) }, { ...good, phone: '1'.repeat(31) }, { ...good, email: `${'a'.repeat(196)}@b.co` }]) {
      const res = await POST(post(body, { ip: uniqueIp() }), params);
      assert.equal(res.status, 400, JSON.stringify(body)?.slice(0, 40));
    }
    assert.equal(fakeDb.calls.length, 0);
  });
});

describe('POST /api/beta/[slug]/signup rate limiting', () => {
  it('1f7ee0f: the 31st request in an hour from one IP gets 429 (30/hour per IP)', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 30; i += 1) assert.equal((await POST(post({}, { ip }), params)).status, 400);
    const res = await POST(post({}, { ip }), params);
    assert.equal(res.status, 429);
    assert.ok(res.headers.get('Retry-After'));
  });

  it('1f7ee0f + bc8155b: spoofed x-forwarded-for cannot dodge the signup limit', async () => {
    const ip = uniqueIp();
    let last = 0;
    for (let i = 0; i < 31; i += 1) last = (await POST(post({}, { ip, headers: { 'x-forwarded-for': `198.51.100.${i}` } }), params)).status;
    assert.equal(last, 429);
  });
});

describe('POST /api/beta/[slug]/signup database handling', () => {
  it('1f7ee0f: an unknown or inactive brokerage is a 404', async () => {
    fakeDb.respond = () => ({ data: null });
    assert.equal((await POST(post(good, { ip: uniqueIp() }), params)).status, 404);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: a brokerage lookup error is a 500, not a "no such brokerage" 404', async () => {
    dbWith({ override: (c) => (c.table === 'beta_brokerages' ? { error: { code: 'XX000', message: 'db down' } } : undefined) });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 500);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: a Supabase error on the spot count returns 500 and does NOT insert as free-deal spot #1', async () => {
    dbWith({ override: (c) => (c.head ? { count: null, error: { code: 'XX000', message: 'db down' } } : undefined) });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    await flush();
    assert.equal(res.status, 500);
    assert.equal(inserts().length, 0);
    assert.equal(resendState.sent.length, 0);
  });

  it('1f7ee0f: a null count with no error also returns 500 without inserting', async () => {
    dbWith({ count: null });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 500);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: an email that already signed up gets 409', async () => {
    dbWith({ override: (c) => (c.table === 'beta_signups' && c.single ? { data: { id: 'abc' } } : undefined) });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 409);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: a unique-violation (23505) from a simultaneous double submit gets 409, not 500', async () => {
    dbWith({ override: (c) => (c.op === 'insert' ? { error: { code: '23505', message: 'duplicate key' } } : undefined) });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 409);
  });

  it('1f7ee0f: any other insert error returns 500 and logs the code and message only, never the email', async () => {
    dbWith({ override: (c) => (c.op === 'insert' ? { error: { code: '42P01', message: 'relation missing' } } : undefined) });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 500);
    assert.deepEqual(errors.mock.calls[0].arguments, ['[beta-signup] insert failed:', '42P01', 'relation missing']);
    assert.equal(JSON.stringify(errors.mock.calls.map((c) => c.arguments)).includes('example.com'), false);
  });
});

describe('POST /api/beta/[slug]/signup success', () => {
  it('3 of 5 spots taken: the new signup gets free-deal spot #4 with 1 remaining, saved normalized', async () => {
    dbWith({ limit: 5, count: 3 });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.equal(res.status, 200);
    assert.deepEqual(await readJson(res), { success: true, gotFreeDeal: true, spotNumber: 4, remaining: 1 });
    assert.deepEqual(inserts()[0].payload, {
      brokerage_slug: 'acme',
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      phone: '555-0100',
      free_deal: true,
      spot_number: 4,
      source: 'acme-event',
    });
  });

  it('all spots taken: the signup is waitlisted with no free deal and 0 remaining', async () => {
    dbWith({ limit: 5, count: 5 });
    const res = await POST(post(good, { ip: uniqueIp() }), params);
    assert.deepEqual(await readJson(res), { success: true, gotFreeDeal: false, spotNumber: 6, remaining: 0 });
    assert.equal((inserts()[0].payload as { free_deal: boolean }).free_deal, false);
  });

  it('1f7ee0f: firstName "<a href=evil>Claim</a>" is escaped in the welcome email body (no phishing relay)', async () => {
    const res = await POST(post({ ...good, firstName: '<a href=evil>Claim</a>' }, { ip: uniqueIp() }), params);
    await flush();
    assert.equal(res.status, 200);
    const { html, to } = resendState.sent[0];
    assert.deepEqual(to, ['jane@example.com']);
    assert.equal(html.includes('<a href=evil>'), false);
    assert.ok(html.includes('Hi &lt;a href=evil&gt;Claim&lt;/a&gt;,'));
  });

  it('1f7ee0f: the brokerage name is escaped in the welcome email too', async () => {
    dbWith({ brokerageName: `Evil" <img src=x onerror=alert(1)>` });
    await POST(post(good, { ip: uniqueIp() }), params);
    await flush();
    const { html } = resendState.sent[0];
    assert.equal(html.includes('<img src=x'), false);
    assert.ok(html.includes('Evil&quot; &lt;img src=x onerror=alert(1)&gt;'));
  });

  it('1f7ee0f: Telegram fields are escaped, and a Telegram outage does not turn a saved signup into a 500', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'tok';
    process.env.TELEGRAM_CHAT_ID = '9';
    stubFetch(() => {
      throw new TypeError('fetch failed');
    });
    const res = await POST(post({ ...good, lastName: '<i>Doe</i>' }, { ip: uniqueIp() }), params);
    assert.equal(res.status, 200);
    assert.equal(inserts().length, 1);
    const text = (JSON.parse(fetchCalls[0].body ?? '') as { text: string }).text;
    assert.ok(text.includes('&lt;i&gt;Doe&lt;/i&gt;'));
    assert.equal(text.includes('<i>'), false);
  });

  it('1f7ee0f: a Resend failure ({error} or missing key) is logged but the signup still succeeds', async () => {
    resendState.error = { name: 'rate_limit_exceeded', message: 'slow down' };
    assert.equal((await POST(post(good, { ip: uniqueIp() }), params)).status, 200);
    await flush();
    assert.deepEqual(errors.mock.calls[0].arguments, ['[WelcomeEmail] Failed to send:', 'rate_limit_exceeded', 'slow down']);

    delete process.env.RESEND_API_KEY;
    assert.equal((await POST(post({ ...good, email: 'other@example.com' }, { ip: uniqueIp() }), params)).status, 200);
    await flush();
    assert.equal(inserts().length, 2);
  });
});
