import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { captureConsoleError, fetchCalls, post, readJson, resetNet, stubFetch, uniqueIp } from '../helpers/net';
import { fakeDb, type DbCall, type DbResult } from '../helpers/supabase-stub';

process.env.YOURCASTLE_FREE_DEAL_LIMIT = '20';
const { POST } = await import('@/app/api/yourcastle/signup/route');

const good = { firstName: 'Jane', lastName: 'Doe', email: 'Jane@Example.com', phone: '555-0100' };
const inserts = () => fakeDb.calls.filter((c: DbCall) => c.op === 'insert');
let errors: ReturnType<typeof captureConsoleError>;

function dbWith(count: number | null, override?: (c: DbCall) => DbResult | undefined) {
  fakeDb.respond = (c) => override?.(c) ?? (c.head ? { count } : {});
}

beforeEach(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  errors = captureConsoleError();
  dbWith(0);
});

afterEach(() => {
  fakeDb.reset();
  resetNet();
  mock.restoreAll();
});

describe('POST /api/yourcastle/signup validation', () => {
  it('1f7ee0f: invalid JSON returns 400', async () => {
    assert.equal((await POST(post('{oops', { ip: uniqueIp(), raw: true }))).status, 400);
  });

  it('1f7ee0f: firstName: 123 returns 400 (was a 500) and email "nope" returns 400 (was accepted)', async () => {
    assert.equal((await POST(post({ ...good, firstName: 123 }, { ip: uniqueIp() }))).status, 400);
    assert.equal((await POST(post({ ...good, email: 'nope' }, { ip: uniqueIp() }))).status, 400);
  });

  it('1f7ee0f: null/array bodies and oversize fields return 400 with no database call', async () => {
    for (const body of [null, [], { ...good, lastName: 'a'.repeat(101) }, { ...good, phone: '1'.repeat(31) }]) {
      assert.equal((await POST(post(body, { ip: uniqueIp() }))).status, 400);
    }
    assert.equal(fakeDb.calls.length, 0);
  });
});

describe('POST /api/yourcastle/signup rate limiting', () => {
  it('1f7ee0f: the 31st request in an hour from one IP gets 429', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 30; i += 1) assert.equal((await POST(post({}, { ip }))).status, 400);
    assert.equal((await POST(post({}, { ip }))).status, 429);
  });
});

describe('POST /api/yourcastle/signup database handling', () => {
  it('1f7ee0f: a Supabase error on the count returns 500 and does NOT insert as free-deal spot #1', async () => {
    dbWith(null, (c) => (c.head ? { count: null, error: { code: 'XX000', message: 'db down' } } : undefined));
    const res = await POST(post(good, { ip: uniqueIp() }));
    assert.equal(res.status, 500);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: a duplicate-check error returns 500 (not treated as "no duplicate")', async () => {
    dbWith(0, (c) => (c.single ? { error: { code: 'XX000', message: 'db down' } } : undefined));
    const res = await POST(post(good, { ip: uniqueIp() }));
    assert.equal(res.status, 500);
    assert.equal(inserts().length, 0);
  });

  it('1f7ee0f: an existing email gets 409, and a unique-violation on insert gets 409', async () => {
    dbWith(0, (c) => (c.single ? { data: { id: 'abc' } } : undefined));
    assert.equal((await POST(post(good, { ip: uniqueIp() }))).status, 409);
    dbWith(0, (c) => (c.op === 'insert' ? { error: { code: '23505', message: 'duplicate key' } } : undefined));
    assert.equal((await POST(post(good, { ip: uniqueIp() }))).status, 409);
  });

  it('1f7ee0f: an insert error logs the code and message only, never the email', async () => {
    dbWith(0, (c) => (c.op === 'insert' ? { error: { code: '42P01', message: 'relation missing' } } : undefined));
    assert.equal((await POST(post(good, { ip: uniqueIp() }))).status, 500);
    assert.deepEqual(errors.mock.calls[0].arguments, ['[yourcastle-signup] insert failed:', '42P01', 'relation missing']);
  });
});

describe('POST /api/yourcastle/signup success', () => {
  it('19 of 20 spots taken: the new signup gets the last free deal (spot #20, 0 remaining)', async () => {
    dbWith(19);
    const res = await POST(post(good, { ip: uniqueIp() }));
    assert.deepEqual(await readJson(res), { success: true, gotFreeDeal: true, spotNumber: 20, remaining: 0 });
    assert.deepEqual(inserts()[0].payload, {
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      phone: '555-0100',
      brokerage: 'Your Castle Real Estate',
      free_deal: true,
      spot_number: 20,
      source: 'yourcastle-event-2026',
    });
  });

  it('20 of 20 taken: waitlisted, no free deal', async () => {
    dbWith(20);
    const res = await POST(post(good, { ip: uniqueIp() }));
    assert.deepEqual(await readJson(res), { success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });

  it('1f7ee0f: Telegram fields are escaped, and a Telegram outage still returns the success response', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'tok';
    process.env.TELEGRAM_CHAT_ID = '9';
    stubFetch(() => Response.json({ ok: false }, { status: 502 }));
    const res = await POST(post({ ...good, firstName: '<script>x</script>' }, { ip: uniqueIp() }));
    assert.equal(res.status, 200);
    const text = (JSON.parse(fetchCalls[0].body ?? '') as { text: string }).text;
    assert.ok(text.includes('&lt;script&gt;x&lt;/script&gt;'));
    assert.equal(text.includes('<script>'), false);
  });
});
