import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { captureConsoleError, fetchCalls, flush, post, readJson, resetNet, stubFetch, uniqueIp } from '../helpers/net';
import { fakeDb, type DbCall } from '../helpers/supabase-stub';
import { resendState } from '../helpers/resend-stub';
import { POST } from '@/app/api/contact/route';

const good = { name: 'Jane Doe', email: 'Jane@Example.com', phone: '555-0100', company: 'Acme Realty', message: 'Hello there' };
const inserts = () => fakeDb.calls.filter((c: DbCall) => c.op === 'insert');
let errors: ReturnType<typeof captureConsoleError>;

beforeEach(() => {
  process.env.RESEND_API_KEY = 'test-key';
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  errors = captureConsoleError();
});

afterEach(() => {
  fakeDb.reset();
  resendState.reset();
  resetNet();
  mock.restoreAll();
});

describe('POST /api/contact validation', () => {
  it('5bf16e5: invalid JSON returns 400', async () => {
    const res = await POST(post('{not json', { ip: uniqueIp(), raw: true }));
    assert.equal(res.status, 400);
    assert.equal((await readJson(res)).error, 'Invalid JSON body');
  });

  it('5bf16e5: body null (was a 500) and other non-object bodies return 400', async () => {
    for (const body of [null, [], 'text', 42]) {
      const res = await POST(post(body, { ip: uniqueIp() }));
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal(inserts().length, 0);
  });

  it('rejects wrong types, missing fields and oversize fields with 400 and writes nothing', async () => {
    const bad: Array<[string, Record<string, unknown>]> = [
      ['name is a number', { ...good, name: 123 }],
      ['name missing', { ...good, name: undefined }],
      ['name over 100', { ...good, name: 'a'.repeat(101) }],
      ['email over 200', { ...good, email: `${'a'.repeat(196)}@b.co` }],
      ['message missing', { ...good, message: '   ' }],
      ['message over 5000', { ...good, message: 'm'.repeat(5001) }],
      ['phone over 30', { ...good, phone: '1'.repeat(31) }],
      ['company over 200', { ...good, company: 'c'.repeat(201) }],
    ];
    for (const [label, body] of bad) {
      const res = await POST(post(body, { ip: uniqueIp() }));
      assert.equal(res.status, 400, label);
    }
    assert.equal(inserts().length, 0);
  });

  it('rejects a malformed email with "Invalid email format"', async () => {
    for (const email of ['nope', 'a@b', 'a b@c.co']) {
      const res = await POST(post({ ...good, email }, { ip: uniqueIp() }));
      assert.equal(res.status, 400, email);
      assert.equal((await readJson(res)).error, 'Invalid email format');
    }
  });

  it('honeypot: a filled "website" field gets a silent 200 with no database write, email or Telegram', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 't';
    process.env.TELEGRAM_CHAT_ID = '1';
    const res = await POST(post({ ...good, website: 'http://spam.example' }, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 200);
    assert.deepEqual(await readJson(res), { success: true });
    assert.equal(fakeDb.calls.length, 0);
    assert.equal(resendState.sent.length, 0);
    assert.equal(fetchCalls.length, 0);
  });
});

describe('POST /api/contact rate limiting', () => {
  it('429 on the 6th request from one IP, with Retry-After', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 5; i += 1) assert.equal((await POST(post(good, { ip }))).status, 200);
    const res = await POST(post(good, { ip }));
    assert.equal(res.status, 429);
    assert.ok(Number(res.headers.get('Retry-After')) >= 1);
    assert.equal(inserts().length, 5);
  });

  it('bc8155b: rotating x-forwarded-for does not bypass the limit when cf-connecting-ip is fixed', async () => {
    const ip = uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      statuses.push((await POST(post(good, { ip, headers: { 'x-forwarded-for': `203.0.113.${i}` } }))).status);
    }
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
  });

  it('a different IP has its own budget', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 5; i += 1) await POST(post(good, { ip }));
    assert.equal((await POST(post(good, { ip: uniqueIp() }))).status, 200);
  });
});

describe('POST /api/contact success and failure paths', () => {
  it('saves a normalized submission (lowercased email, ip from cf-connecting-ip) and returns 200', async () => {
    const ip = uniqueIp();
    const res = await POST(post(good, { ip, headers: { 'user-agent': 'node-test' } }));
    assert.equal(res.status, 200);
    assert.deepEqual(inserts()[0].payload, {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '555-0100',
      company: 'Acme Realty',
      message: 'Hello there',
      ip,
      user_agent: 'node-test',
    });
  });

  it('stores null (not the string "unknown") when no client IP can be determined', async () => {
    await POST(post(good));
    assert.equal((inserts()[0].payload as { ip: unknown }).ip, null);
  });

  it('5bf16e5: an email that tries to break out of href="mailto:..." is escaped in the notification email', async () => {
    const res = await POST(post({ ...good, email: 'a"onclick="x"@b.co' }, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 200);
    assert.equal(resendState.sent.length, 1);
    const { html } = resendState.sent[0];
    assert.ok(html.includes('href="mailto:a&quot;onclick=&quot;x&quot;@b.co"'), 'mailto href keeps the quotes escaped');
    assert.equal(html.includes('"onclick="'), false);
  });

  it('5bf16e5: HTML in name, company and message is escaped in the email body', async () => {
    await POST(post({ ...good, name: '<script>alert(1)</script>', company: `<b>"x"</b>`, message: '<img src=x onerror=alert(1)>' }, { ip: uniqueIp() }));
    await flush();
    const { html } = resendState.sent[0];
    for (const raw of ['<script>alert', '<img src=x', '<b>"x"</b>']) assert.equal(html.includes(raw), false, raw);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  });

  it('5bf16e5: a Resend {error} reply is logged instead of silently dropped, and the visitor still gets 200', async () => {
    resendState.error = { name: 'validation_error', message: 'domain not verified' };
    const res = await POST(post(good, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 200);
    assert.deepEqual(errors.mock.calls[0].arguments, ['[contact] Resend send failed:', 'validation_error', 'domain not verified']);
  });

  it('a missing RESEND_API_KEY (the client throws) does not fail the request', async () => {
    delete process.env.RESEND_API_KEY;
    const res = await POST(post(good, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 200);
    assert.equal(resendState.sent.length, 0);
    assert.equal(errors.mock.callCount(), 1);
  });

  it('a Supabase insert error returns 500 and sends no email or Telegram', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 't';
    process.env.TELEGRAM_CHAT_ID = '1';
    fakeDb.respond = () => ({ error: { code: '42501', message: 'denied' } });
    const res = await POST(post(good, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 500);
    assert.equal(resendState.sent.length, 0);
    assert.equal(fetchCalls.length, 0);
  });

  it('5bf16e5: Telegram text is HTML-escaped and a Telegram outage does not fail the request', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'tok';
    process.env.TELEGRAM_CHAT_ID = '7';
    stubFetch(() => Response.json({ ok: false }, { status: 500 }));
    const res = await POST(post({ ...good, name: '<b>Boss</b>' }, { ip: uniqueIp() }));
    await flush();
    assert.equal(res.status, 200);
    const text = (JSON.parse(fetchCalls[0].body ?? '') as { text: string }).text;
    assert.ok(text.includes('&lt;b&gt;Boss&lt;/b&gt;'));
    assert.equal(text.includes('<b>Boss</b>'), false);
  });

  it('long messages are truncated to 200 characters in the Telegram notification', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'tok';
    process.env.TELEGRAM_CHAT_ID = '7';
    stubFetch(() => Response.json({ ok: true }));
    await POST(post({ ...good, message: 'z'.repeat(1000) }, { ip: uniqueIp() }));
    await flush();
    const text = (JSON.parse(fetchCalls[0].body ?? '') as { text: string }).text;
    assert.ok(text.includes(`${'z'.repeat(200)}…`));
    assert.equal(text.includes('z'.repeat(201)), false);
  });
});
