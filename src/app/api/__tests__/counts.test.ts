import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as betaCount } from '@/app/api/beta/[slug]/count/route';
import { GET as castleCount } from '@/app/api/yourcastle/count/route';
import { fakeDb } from '../../../test-utils/fake-supabase';
import { readJson } from '../../../test-utils/http';

vi.mock('@/lib/supabase', async () => {
  const { fakeDb } = await import('../../../test-utils/fake-supabase');
  return { supabaseAdmin: fakeDb.client };
});

const ctx = { params: Promise.resolve({ slug: 'acme' }) };
const req = new Request('http://localhost/api/count');
const dbError = { code: '57014', message: 'statement timeout' };

beforeEach(() => {
  fakeDb.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('GET /api/beta/[slug]/count', () => {
  const brokerage = (limit = 10) => fakeDb.script('beta_brokerages.single', { data: { free_deal_limit: limit }, error: null });

  it('reports claimed, remaining and limit', async () => {
    brokerage(10);
    fakeDb.script('beta_signups.count', { count: 4, error: null });
    const res = await betaCount(req, ctx);
    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ claimed: 4, remaining: 6, limit: 10 });
  });

  it('never reports a negative remaining when over the limit', async () => {
    brokerage(3);
    fakeDb.script('beta_signups.count', { count: 9, error: null });
    expect(await readJson(await betaCount(req, ctx))).toEqual({ claimed: 9, remaining: 0, limit: 3 });
  });

  it('returns 404 for an unknown brokerage', async () => {
    fakeDb.script('beta_brokerages.single', { data: null, error: null });
    expect((await betaCount(req, ctx)).status).toBe(404);
  });

  it('returns 500, not 404, when the brokerage lookup fails', async () => {
    fakeDb.script('beta_brokerages.single', { data: null, error: dbError });
    const res = await betaCount(req, ctx);
    expect(res.status).toBe(500);
    expect((await readJson(res)).error).toMatch(/refresh/i);
  });

  it('returns 500, not "all spots free", when the count query fails', async () => {
    brokerage(10);
    fakeDb.script('beta_signups.count', { count: null, error: dbError });
    const res = await betaCount(req, ctx);
    expect(res.status).toBe(500);
    const body = await readJson(res);
    expect(body).not.toHaveProperty('remaining');
    expect(body).not.toHaveProperty('claimed');
  });

  it('returns 500 when count is null without an error', async () => {
    brokerage(10);
    fakeDb.script('beta_signups.count', { count: null, error: null });
    expect((await betaCount(req, ctx)).status).toBe(500);
  });
});

describe('GET /api/yourcastle/count', () => {
  it('reports claimed, remaining and the limit of 20', async () => {
    fakeDb.script('yourcastle_signups.count', { count: 7, error: null });
    expect(await readJson(await castleCount())).toEqual({ claimed: 7, remaining: 13, limit: 20 });
  });

  it('reports 0 remaining, not negative, once past the limit', async () => {
    fakeDb.script('yourcastle_signups.count', { count: 25, error: null });
    expect(await readJson(await castleCount())).toEqual({ claimed: 25, remaining: 0, limit: 20 });
  });

  it('returns 500, not "all 20 spots free", when the count query fails', async () => {
    fakeDb.script('yourcastle_signups.count', { count: null, error: dbError });
    const res = await castleCount();
    expect(res.status).toBe(500);
    expect(await readJson(res)).not.toHaveProperty('remaining');
  });

  it('returns 500 when count is null without an error', async () => {
    fakeDb.script('yourcastle_signups.count', { count: null, error: null });
    expect((await castleCount()).status).toBe(500);
  });
});
