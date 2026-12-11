import { beforeEach, describe, expect, it, vi } from 'vitest';
import { okResponse, postJson, validSignup, type DbResult, type FakeDb } from '../helpers';

const db: FakeDb = await vi.hoisted(async () => (await import('../helpers')).createDb());
const send = vi.hoisted(() => vi.fn());

vi.mock('@/lib/supabase', () => ({ supabaseAdmin: { from: db.from }, supabase: { from: db.from } }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const brokerage = { name: 'Acme <Realty>', free_deal_limit: 5, source_tag: 'acme-2026' };
const dbError = { code: 'XX000', message: 'connection reset' };

type Post = (req: Request) => Promise<Response>;

// Fresh modules per test so each route's in-memory rate limiter starts empty.
const routes: Array<{
  name: string;
  table: string;
  limit: number;
  /** Results for the queries that run before the duplicate check. */
  before: DbResult[];
  load: () => Promise<Post>;
}> = [
  {
    name: 'beta/[slug]/signup',
    table: 'beta_signups',
    limit: brokerage.free_deal_limit,
    before: [{ data: brokerage, error: null }],
    load: async () => {
      vi.resetModules();
      const { POST } = await import('@/app/api/beta/[slug]/signup/route');
      return (req) => POST(req, { params: Promise.resolve({ slug: 'acme' }) });
    },
  },
  {
    name: 'yourcastle/signup',
    table: 'yourcastle_signups',
    limit: 20,
    before: [],
    load: async () => {
      vi.resetModules();
      const { POST } = await import('@/app/api/yourcastle/signup/route');
      return POST;
    },
  },
];

beforeEach(() => {
  db.reset();
  send.mockReset();
  send.mockResolvedValue({ data: { id: 'email_1' }, error: null });
});

describe.each(routes)('POST /api/$name', ({ name, table, limit, before, load }) => {
  const URL = `http://localhost/api/${name}`;
  const queue = (...rest: DbResult[]) => db.queue.push(...before, ...rest);

  it('happy path: inserts normalized fields, gives a free deal and notifies Telegram', async () => {
    const fetchMock = vi.fn(async () => okResponse({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    queue({ data: null, error: null }, { count: 2, error: null }, { error: null });
    const post = await load();

    const res = await post(postJson(URL, { ...validSignup, firstName: ' Ada ' }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 3, remaining: limit - 3 });
    expect(db.inserts()).toEqual([
      expect.objectContaining({ first_name: 'Ada', email: 'ada@example.com', free_deal: true, spot_number: 3 }),
    ]);
    expect(db.queries.filter((q) => q.table === table).length).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['non-string firstName', { ...validSignup, firstName: 1 }, 'All fields are required'],
    ['malformed email', { ...validSignup, email: 'nope' }, 'Invalid email format'],
    ['malformed JSON', '{bad', 'Invalid JSON body'],
  ])('returns 400 for %s before any DB call (report bug 5)', async (_label, body, error) => {
    const post = await load();
    const res = await post(postJson(URL, body));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 409 when the email already has a spot', async () => {
    queue({ data: { id: 1 }, error: null });
    const post = await load();
    const res = await post(postJson(URL, validSignup));
    expect(res.status).toBe(409);
    expect(db.inserts()).toEqual([]);
  });

  it('returns 409 on an insert unique violation (concurrent double-submit; old code: 500)', async () => {
    queue({ data: null, error: null }, { count: 0, error: null }, { error: { code: '23505', message: 'dup' } });
    const post = await load();
    const res = await post(postJson(URL, validSignup));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
  });

  it('returns 500 and does not insert when the duplicate check errors', async () => {
    queue({ data: null, error: dbError });
    const post = await load();
    expect((await post(postJson(URL, validSignup))).status).toBe(500);
    expect(db.inserts()).toEqual([]);
  });

  it('returns 500 and does not insert when the count query errors (old code: spot #1 and a free deal)', async () => {
    queue({ data: null, error: null }, { count: null, error: dbError });
    const post = await load();
    const res = await post(postJson(URL, validSignup));
    expect(res.status).toBe(500);
    expect(db.inserts()).toEqual([]);
  });

  it('logs only the error code and message, not the whole Postgres error (PII)', async () => {
    queue({ data: null, error: null }, { count: null, error: { ...dbError, details: 'Key (email)=(ada@example.com)' } });
    const post = await load();
    await post(postJson(URL, validSignup));
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain('connection reset');
    expect(logged).not.toContain('ada@example.com');
  });

  it('waitlists once free deals run out', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse()));
    queue({ data: null, error: null }, { count: limit, error: null }, { error: null });
    const post = await load();
    const res = await post(postJson(URL, validSignup));
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: limit + 1, remaining: 0 });
  });

  it('still returns 200 for a saved signup when Telegram is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNRESET'); }));
    queue({ data: null, error: null }, { count: 0, error: null }, { error: null });
    const post = await load();
    expect((await post(postJson(URL, validSignup))).status).toBe(200);
  });

  it('escapes user fields in the Telegram HTML message', async () => {
    const fetchMock = vi.fn(async () => okResponse());
    vi.stubGlobal('fetch', fetchMock);
    queue({ data: null, error: null }, { count: 0, error: null }, { error: null });
    const post = await load();
    await post(postJson(URL, { ...validSignup, firstName: '<b>Ada</b>', lastName: 'O"Neil & Co' }));
    const text = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).text;
    expect(text).toContain('&lt;b&gt;Ada&lt;/b&gt; O&quot;Neil &amp; Co');
    expect(text).not.toContain('<b>Ada</b>');
  });

  it('does not spend the rate-limit budget on invalid input (venue Wi-Fi fix)', async () => {
    const post = await load();
    for (let i = 0; i < 200; i++) {
      const body = i % 2 ? '{bad' : { ...validSignup, email: 'nope' };
      expect((await post(postJson(URL, body))).status).toBe(400);
    }
    // Old code: every 400 counted, so this valid attempt got 429.
    expect((await post(postJson(URL, validSignup))).status).not.toBe(429);
  });

  it('rate-limits the 151st valid attempt in an hour from one IP', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse()));
    const post = await load();
    for (let i = 0; i < 150; i++) {
      expect((await post(postJson(URL, validSignup))).status).not.toBe(429);
    }
    expect((await post(postJson(URL, validSignup))).status).toBe(429);
  });
});

describe('POST /api/beta/[slug]/signup only', () => {
  const URL = 'http://localhost/api/beta/acme/signup';
  const load = routes[0].load;

  it('gives each brokerage slug its own rate-limit budget for the same IP', async () => {
    vi.resetModules();
    const { POST } = await import('@/app/api/beta/[slug]/signup/route');
    const post = (slug: string) =>
      POST(postJson(`http://localhost/api/beta/${slug}/signup`, validSignup), { params: Promise.resolve({ slug }) });
    for (let i = 0; i < 150; i++) expect((await post('acme')).status).not.toBe(429);
    expect((await post('acme')).status).toBe(429);
    // Same IP, different brokerage: old code shared one 'beta-signup' bucket and returned 429.
    expect((await post('zenith')).status).not.toBe(429);
  });

  it('returns 404 for an unknown or inactive brokerage', async () => {
    db.queue.push({ data: null, error: null });
    const post = await load();
    expect((await post(postJson(URL, validSignup))).status).toBe(404);
  });

  it('returns 500 when the brokerage lookup errors', async () => {
    db.queue.push({ data: null, error: dbError });
    const post = await load();
    expect((await post(postJson(URL, validSignup))).status).toBe(500);
  });

  it('escapes firstName and brokerage name in the welcome email and Telegram (HTML injection)', async () => {
    const fetchMock = vi.fn(async () => okResponse());
    vi.stubGlobal('fetch', fetchMock);
    db.queue.push({ data: brokerage, error: null }, { data: null, error: null }, { count: 0, error: null }, { error: null });
    const post = await load();

    await post(postJson(URL, { ...validSignup, firstName: '<a href="https://evil">Click</a>' }));

    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const mail = send.mock.calls[0][0] as { html: string; to: string[] };
    expect(mail.to).toEqual(['ada@example.com']);
    expect(mail.html).not.toContain('<a href="https://evil">');
    expect(mail.html).toContain('Hi &lt;a href=&quot;https://evil&quot;&gt;Click&lt;/a&gt;,');
    const text = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).text;
    expect(text).toContain('Acme &lt;Realty&gt;');
  });

  it('logs a Resend { error } result', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse()));
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad from' } });
    db.queue.push({ data: brokerage, error: null }, { data: null, error: null }, { count: 0, error: null }, { error: null });
    const post = await load();
    await post(postJson(URL, validSignup));
    await vi.waitFor(() =>
      expect(console.error).toHaveBeenCalledWith('[WelcomeEmail] Failed to send:', 'validation_error', 'bad from'),
    );
  });
});
