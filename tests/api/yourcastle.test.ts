import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/yourcastle/signup/route';
import { GET } from '@/app/api/yourcastle/count/route';
import { jsonResponse, postJson, uniqueIp } from '../helpers/http';
import { fail, ok, queueTables } from '../helpers/supabase';

// Both routes read the limit at import time, so pin it before they load.
vi.hoisted(() => {
  vi.stubEnv('YOURCASTLE_FREE_DEAL_LIMIT', '20');
});

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: db }));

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

const ENDPOINT = 'http://localhost/api/yourcastle/signup';
const VALID = { firstName: 'Ana', lastName: 'Lopez', email: 'ana@example.com', phone: '303-555-0100' };
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  db.from.mockReset();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  afterTasks.length = 0;
});

describe('POST /api/yourcastle/signup', () => {
  it('claims a free deal and notifies Telegram with escaped text', async () => {
    const insert = ok(null);
    queueTables(db.from, { yourcastle_signups: [ok([]), ok(null, 5), insert] });

    const res = await POST(postJson(ENDPOINT, { ...VALID, lastName: "O'Brien" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 6, remaining: 14 });
    expect(insert.argsOf('insert')[0][0]).toMatchObject({
      email: 'ana@example.com',
      last_name: "O'Brien",
      free_deal: true,
      spot_number: 6,
      source: 'yourcastle-event-2026',
    });

    await flushAfter();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('Ana O&#39;Brien');
  });

  it('waitlists once 20 free deals are claimed', async () => {
    queueTables(db.from, { yourcastle_signups: [ok([]), ok(null, 20), ok(null)] });
    const res = await POST(postJson(ENDPOINT, VALID));
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
  });

  // Regression (1c1c469): an awaited Telegram failure after a saved signup returned 500.
  it('still returns 200 when the Telegram fetch rejects', async () => {
    queueTables(db.from, { yourcastle_signups: [ok([]), ok(null, 0), ok(null)] });
    fetchMock.mockRejectedValue(new Error('network down'));

    const res = await POST(postJson(ENDPOINT, VALID));
    expect(res.status).toBe(200);
    await flushAfter();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('[yourcastle-signup] Telegram notification failed:', 'network down');
  });

  // Regression (1c1c469): non-string fields threw a TypeError (500).
  it('returns 400 for non-string fields without querying', async () => {
    const res = await POST(postJson(ENDPOINT, { ...VALID, email: 5 }));
    expect(res.status).toBe(400);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 409 for a duplicate email', async () => {
    queueTables(db.from, { yourcastle_signups: [ok([{ id: 7 }])] });
    expect((await POST(postJson(ENDPOINT, VALID))).status).toBe(409);
  });

  it('returns 500 when the duplicate check errors', async () => {
    queueTables(db.from, { yourcastle_signups: [fail('timeout', '57014')] });
    expect((await POST(postJson(ENDPOINT, VALID))).status).toBe(500);
  });

  // Regression (1c1c469): a failed count became 0 and handed out a free deal.
  it('returns 500 and inserts nothing when the count errors', async () => {
    queueTables(db.from, { yourcastle_signups: [ok([]), fail('timeout', '57014')] });
    const res = await POST(postJson(ENDPOINT, VALID));
    expect(res.status).toBe(500);
    expect(db.from).toHaveBeenCalledTimes(2);
    expect(afterTasks).toHaveLength(0);
  });

  it('returns 409 when the insert hits a unique violation', async () => {
    queueTables(db.from, { yourcastle_signups: [ok([]), ok(null, 1), fail('duplicate key', '23505')] });
    expect((await POST(postJson(ENDPOINT, VALID))).status).toBe(409);
    expect(afterTasks).toHaveLength(0);
  });

  it('rate-limits the 51st request from one IP within an hour', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 50; i += 1) {
      expect((await POST(postJson(ENDPOINT, {}, ip))).status).toBe(400);
    }
    expect((await POST(postJson(ENDPOINT, VALID, ip))).status).toBe(429);
  });
});

describe('GET /api/yourcastle/count', () => {
  it('returns claimed and remaining spots', async () => {
    queueTables(db.from, { yourcastle_signups: [ok(null, 8)] });
    expect(await (await GET()).json()).toEqual({ claimed: 8, remaining: 12, limit: 20 });
  });

  // Regression (b729a90): the count error is now logged, with the same response shape.
  it('keeps the response shape and logs when the count errors', async () => {
    queueTables(db.from, { yourcastle_signups: [fail('timeout', '57014')] });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 0, remaining: 20, limit: 20 });
    expect(console.error).toHaveBeenCalledWith('[yourcastle-count] count failed:', '57014', 'timeout');
  });
});
