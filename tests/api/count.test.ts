import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeDb } from '../helpers';

const db: FakeDb = await vi.hoisted(async () => (await import('../helpers')).createDb());

vi.mock('@/lib/supabase', () => ({ supabaseAdmin: { from: db.from }, supabase: { from: db.from } }));

const dbError = { code: 'XX000', message: 'connection reset' };

beforeEach(() => db.reset());

describe('GET /api/yourcastle/count', () => {
  const load = async () => {
    vi.resetModules();
    return (await import('@/app/api/yourcastle/count/route')).GET;
  };

  it('happy path: reports claimed and remaining', async () => {
    db.queue.push({ count: 7, error: null });
    const res = await (await load())();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 7, remaining: 13, limit: 20 });
  });

  it('never reports negative remaining', async () => {
    db.queue.push({ count: 25, error: null });
    expect(await (await (await load())()).json()).toEqual({ claimed: 25, remaining: 0, limit: 20 });
  });

  it('returns 500 on a DB error instead of "all spots left" (report bug 6)', async () => {
    db.queue.push({ count: null, error: dbError });
    const res = await (await load())();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Count unavailable' });
  });
});

describe('GET /api/beta/[slug]/count', () => {
  const get = async () => {
    vi.resetModules();
    const { GET } = await import('@/app/api/beta/[slug]/count/route');
    return GET(new Request('http://localhost/api/beta/acme/count'), { params: Promise.resolve({ slug: 'acme' }) });
  };

  it('happy path: reports claimed and remaining for the brokerage', async () => {
    db.queue.push({ data: { free_deal_limit: 10 }, error: null }, { count: 4, error: null });
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 4, remaining: 6, limit: 10 });
  });

  it('returns 404 for an unknown brokerage', async () => {
    db.queue.push({ data: null, error: null });
    expect((await get()).status).toBe(404);
  });

  it('returns 500 when the brokerage lookup errors (old code: 404)', async () => {
    db.queue.push({ data: null, error: dbError });
    expect((await get()).status).toBe(500);
  });

  it('returns 500 when the count errors (old code: 200 with every spot open)', async () => {
    db.queue.push({ data: { free_deal_limit: 10 }, error: null }, { count: null, error: dbError });
    const res = await get();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Count unavailable' });
  });
});
