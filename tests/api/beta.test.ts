import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/beta/[slug]/signup/route';
import { GET } from '@/app/api/beta/[slug]/count/route';
import { jsonResponse, postJson, uniqueIp } from '../helpers/http';
import { fail, ok, queueTables } from '../helpers/supabase';

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: db }));

const resendSend = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: resendSend };
  },
}));

// next/server's after() throws outside a Next request scope; run the task and keep its promise.
const afterTasks = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (task: () => unknown) => {
    afterTasks.push(Promise.resolve().then(task));
  },
}));

async function flushAfter(): Promise<void> {
  await Promise.all(afterTasks.splice(0));
}

const SLUG = 'exprealty';
const BROKERAGE = { name: 'eXp Realty', free_deal_limit: 10, source_tag: 'exp-event' };
const VALID = { firstName: 'Ana', lastName: 'Lopez', email: ' Ana@Example.com ', phone: '303-555-0100' };
const fetchMock = vi.fn<typeof fetch>();

function signup(body: unknown, slug = SLUG, ip = uniqueIp()) {
  return POST(postJson(`http://localhost/api/beta/${slug}/signup`, body, ip), { params: Promise.resolve({ slug }) });
}

function count(slug = SLUG) {
  return GET(new Request(`http://localhost/api/beta/${slug}/count`), { params: Promise.resolve({ slug }) });
}

beforeEach(() => {
  db.from.mockReset();
  resendSend.mockReset();
  resendSend.mockResolvedValue({ data: { id: 'email_1' }, error: null });
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  afterTasks.length = 0;
});

describe('POST /api/beta/[slug]/signup', () => {
  it('claims a free deal, saves normalized values, then sends the welcome email and Telegram', async () => {
    const lookup = ok(BROKERAGE);
    const duplicate = ok([]);
    const counted = ok(null, 3);
    const insert = ok(null);
    queueTables(db.from, { beta_brokerages: [lookup], beta_signups: [duplicate, counted, insert] });

    const res = await signup(VALID);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 4, remaining: 6 });

    expect(lookup.argsOf('eq')).toEqual([['slug', SLUG], ['active', true]]);
    // The duplicate check uses the same normalized email as the insert.
    expect(duplicate.argsOf('eq')).toEqual([['brokerage_slug', SLUG], ['email', 'ana@example.com']]);
    expect(insert.argsOf('insert')).toEqual([[{
      brokerage_slug: SLUG,
      first_name: 'Ana',
      last_name: 'Lopez',
      email: 'ana@example.com',
      phone: '303-555-0100',
      free_deal: true,
      spot_number: 4,
      source: 'exp-event',
    }]]);

    await flushAfter();
    expect(resendSend).toHaveBeenCalledTimes(1);
    expect(resendSend.mock.calls[0][0]).toMatchObject({
      to: ['ana@example.com'],
      subject: 'You claimed a free deal, Ana — welcome to Done Deal',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('waitlists once the free deals are gone', async () => {
    queueTables(db.from, {
      beta_brokerages: [ok(BROKERAGE)],
      beta_signups: [ok([]), ok(null, 10), ok(null)],
    });

    const res = await signup(VALID);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: 11, remaining: 0 });
  });

  it('escapes the brokerage name in the welcome email and Telegram text', async () => {
    queueTables(db.from, {
      beta_brokerages: [ok({ ...BROKERAGE, name: 'Acme <script>' })],
      beta_signups: [ok([]), ok(null, 0), ok(null)],
    });

    expect((await signup(VALID)).status).toBe(200);
    await flushAfter();
    const html = String((resendSend.mock.calls[0][0] as { html: string }).html);
    expect(html).toContain('Acme &lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('Acme &lt;script&gt;');
  });

  it('returns 404 for a malformed slug without querying', async () => {
    const res = await signup(VALID, 'Exp Realty');
    expect(res.status).toBe(404);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid input without querying', async () => {
    const res = await signup({ ...VALID, firstName: '<a href=x>' });
    expect(res.status).toBe(400);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown or inactive brokerage', async () => {
    queueTables(db.from, { beta_brokerages: [ok(null)] });
    expect((await signup(VALID)).status).toBe(404);
  });

  // Regression (1c1c469): a failed lookup used to look like a 404.
  it('returns 500 when the brokerage lookup errors', async () => {
    queueTables(db.from, { beta_brokerages: [fail('timeout', '57014')] });
    const res = await signup(VALID);
    expect(res.status).toBe(500);
    expect(console.error).toHaveBeenCalledWith('[beta-signup] brokerage lookup failed:', '57014', 'timeout');
  });

  it('returns 409 when the email already signed up', async () => {
    queueTables(db.from, { beta_brokerages: [ok(BROKERAGE)], beta_signups: [ok([{ id: 1 }])] });
    const res = await signup(VALID);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
  });

  it('returns 500 when the duplicate check errors', async () => {
    queueTables(db.from, { beta_brokerages: [ok(BROKERAGE)], beta_signups: [fail('timeout')] });
    expect((await signup(VALID)).status).toBe(500);
  });

  // Regression (1c1c469): a failed count became 0 and handed out spot #1 with a free deal.
  it('returns 500 and inserts nothing when the count errors', async () => {
    queueTables(db.from, {
      beta_brokerages: [ok(BROKERAGE)],
      beta_signups: [ok([]), fail('statement timeout', '57014')],
    });

    const res = await signup(VALID);
    expect(res.status).toBe(500);
    expect(db.from).toHaveBeenCalledTimes(3);
    expect(afterTasks).toHaveLength(0);
  });

  it('returns 500 when the count is null without an error', async () => {
    queueTables(db.from, { beta_brokerages: [ok(BROKERAGE)], beta_signups: [ok([]), ok(null, null)] });
    expect((await signup(VALID)).status).toBe(500);
  });

  // Regression (1c1c469): a concurrent duplicate insert (unique violation) is a 409, not a 500.
  it('returns 409 when the insert hits a unique violation', async () => {
    queueTables(db.from, {
      beta_brokerages: [ok(BROKERAGE)],
      beta_signups: [ok([]), ok(null, 2), fail('duplicate key value violates unique constraint', '23505')],
    });

    const res = await signup(VALID);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
    expect(afterTasks).toHaveLength(0);
  });

  it('returns 500 for other insert errors', async () => {
    queueTables(db.from, {
      beta_brokerages: [ok(BROKERAGE)],
      beta_signups: [ok([]), ok(null, 2), fail('permission denied', '42501')],
    });
    expect((await signup(VALID)).status).toBe(500);
  });

  // Regression (1c1c469): a notification failure after a saved signup used to return 500.
  it('still returns 200 when the email and Telegram notifications fail', async () => {
    queueTables(db.from, { beta_brokerages: [ok(BROKERAGE)], beta_signups: [ok([]), ok(null, 0), ok(null)] });
    resendSend.mockRejectedValue(new Error('network down'));
    fetchMock.mockRejectedValue(new Error('network down'));

    const res = await signup(VALID);
    expect(res.status).toBe(200);
    await expect(flushAfter()).resolves.toBeUndefined();
  });

  it('rate-limits the 51st request from one IP within an hour', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 50; i += 1) {
      expect((await signup({}, SLUG, ip)).status).toBe(400);
    }
    expect((await signup(VALID, SLUG, ip)).status).toBe(429);
  });
});

describe('GET /api/beta/[slug]/count', () => {
  it('returns claimed and remaining spots', async () => {
    queueTables(db.from, { beta_brokerages: [ok({ free_deal_limit: 10 })], beta_signups: [ok(null, 4)] });
    const res = await count();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 4, remaining: 6, limit: 10 });
  });

  it('never reports negative remaining spots', async () => {
    queueTables(db.from, { beta_brokerages: [ok({ free_deal_limit: 10 })], beta_signups: [ok(null, 12)] });
    expect(await (await count()).json()).toEqual({ claimed: 12, remaining: 0, limit: 10 });
  });

  it('returns 404 for a malformed slug without querying', async () => {
    const res = await count('a,b.or(x)');
    expect(res.status).toBe(404);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown brokerage', async () => {
    queueTables(db.from, { beta_brokerages: [ok(null)] });
    expect((await count()).status).toBe(404);
  });

  // Regression (b729a90): a lookup error was returned as a default without logging.
  it('returns 503 with zeroes and logs when the brokerage lookup errors', async () => {
    queueTables(db.from, { beta_brokerages: [fail('connection refused', '08006')] });
    const res = await count();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ claimed: 0, remaining: 0, limit: 0 });
    expect(console.error).toHaveBeenCalledWith('[beta-count] brokerage lookup failed:', '08006', 'connection refused');
  });

  it('keeps the response shape and logs when the count errors', async () => {
    queueTables(db.from, { beta_brokerages: [ok({ free_deal_limit: 10 })], beta_signups: [fail('timeout', '57014')] });
    const res = await count();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 0, remaining: 10, limit: 10 });
    expect(console.error).toHaveBeenCalledWith('[beta-count] count failed:', '57014', 'timeout');
  });
});
