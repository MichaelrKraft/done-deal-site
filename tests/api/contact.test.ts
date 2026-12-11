import { beforeEach, describe, expect, it, vi } from 'vitest';
import { okResponse, postJson, type FakeDb } from '../helpers';

const db: FakeDb = await vi.hoisted(async () => (await import('../helpers')).createDb());
const send = vi.hoisted(() => vi.fn());

vi.mock('@/lib/supabase', () => ({ supabaseAdmin: { from: db.from }, supabase: { from: db.from } }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const URL = 'http://localhost/api/contact';
const valid = { name: 'Ada <b>', email: 'Ada@Example.com', message: 'Hello & bye', phone: '555', company: 'Acme' };

// Fresh module per test so the route's in-memory rate limiter starts empty.
async function load() {
  vi.resetModules();
  return import('@/app/api/contact/route');
}

beforeEach(() => {
  db.reset();
  send.mockReset();
  send.mockResolvedValue({ data: { id: 'email_1' }, error: null });
});

describe('POST /api/contact', () => {
  it('happy path: saves, emails and notifies Telegram with escaped fields', async () => {
    const fetchMock = vi.fn(async () => okResponse({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await load();

    const res = await POST(postJson(URL, valid));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(db.inserts()).toEqual([
      expect.objectContaining({ name: 'Ada <b>', email: 'ada@example.com', ip: '203.0.113.7' }),
    ]);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const mail = send.mock.calls[0][0] as { html: string; to: string[]; replyTo: string };
    expect(mail.to).toEqual(['inbox@example.test']);
    expect(mail.replyTo).toBe('ada@example.com');
    expect(mail.html).toContain('Ada &lt;b&gt;');
    expect(mail.html).not.toContain('Ada <b>');
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const tg = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(tg.text).toContain('Ada &lt;b&gt;');
    expect(tg.text).toContain('Hello &amp; bye');
  });

  it('returns 400 for malformed JSON (report bug 3; old code: 500)', async () => {
    const { POST } = await load();
    const res = await POST(postJson(URL, '{bad'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 400 for a JSON null body (old code: 500)', async () => {
    const { POST } = await load();
    const res = await POST(postJson(URL, 'null'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid body' });
  });

  it('returns 400 with the validation message for bad fields', async () => {
    const { POST } = await load();
    const res = await POST(postJson(URL, { ...valid, phone: '1'.repeat(31) }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Phone exceeds 30 characters' });
  });

  it('honeypot: a filled "website" field returns success without saving', async () => {
    const { POST } = await load();
    const res = await POST(postJson(URL, { ...valid, website: 'spam.example' }));
    expect(res.status).toBe(200);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 500 when the insert fails', async () => {
    db.queue.push({ error: { code: 'XX000', message: 'db down' } });
    const { POST } = await load();
    const res = await POST(postJson(URL, valid));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to save submission' });
  });

  it('logs a Resend { error } result instead of dropping it', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'x', message: 'y' } });
    vi.stubGlobal('fetch', vi.fn(async () => okResponse()));
    const { POST } = await load();
    await POST(postJson(URL, valid));
    await vi.waitFor(() => expect(console.error).toHaveBeenCalledWith('[contact] Resend send failed:', 'x', 'y'));
  });

  it('logs a Telegram non-2xx status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({}, 403)));
    const { POST } = await load();
    await POST(postJson(URL, valid));
    await vi.waitFor(() =>
      expect(console.error).toHaveBeenCalledWith('[contact] Telegram notification failed: HTTP', 403),
    );
  });

  it('rate-limits the 6th request in an hour from one IP', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse()));
    const { POST } = await load();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(postJson(URL, valid))).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
