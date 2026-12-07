import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as betaCount } from '@/app/api/beta/[slug]/count/route';
import { GET as yourCastleCount } from '@/app/api/yourcastle/count/route';
import { fakeSupabaseAdmin as db } from './helpers/supabase-fake';
import { slugParams } from './helpers/http';

vi.hoisted(() => {
  vi.stubEnv('YOURCASTLE_FREE_DEAL_LIMIT', '20');
});

vi.mock('@/lib/supabase', async () => {
  const { fakeSupabaseAdmin } = await import('./helpers/supabase-fake');
  return { supabaseAdmin: fakeSupabaseAdmin, supabase: fakeSupabaseAdmin };
});

const UNAVAILABLE = { error: 'Could not load count', claimed: null, remaining: null };

beforeEach(() => {
  db.reset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('GET /api/yourcastle/count', () => {
  it('returns claimed, remaining and the limit', async () => {
    db.reset({ 'yourcastle_signups:count': { count: 7, error: null } });
    const res = await yourCastleCount();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 7, remaining: 13, limit: 20 });
  });

  it('never reports negative remaining once the limit is passed', async () => {
    db.reset({ 'yourcastle_signups:count': { count: 25, error: null } });
    expect(await (await yourCastleCount()).json()).toEqual({ claimed: 25, remaining: 0, limit: 20 });
  });

  it('returns 500 with remaining null, not "20 of 20 remaining", when the query errors', async () => {
    db.reset({ 'yourcastle_signups:count': { count: null, error: { code: '57014' } } });
    const res = await yourCastleCount();
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ ...UNAVAILABLE, limit: 20 });
    expect(body.remaining).not.toBe(20);
  });

  it('returns 500 with remaining null when the count comes back null with no error', async () => {
    db.reset({ 'yourcastle_signups:count': { count: null, error: null } });
    const res = await yourCastleCount();
    expect(res.status).toBe(500);
    expect((await res.json()).remaining).toBeNull();
  });

  it('returns 500 with remaining null when the database client throws', async () => {
    db.reset({ 'yourcastle_signups:count': () => { throw new Error('connection reset'); } });
    const res = await yourCastleCount();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ...UNAVAILABLE, limit: 20 });
  });
});

describe('GET /api/beta/[slug]/count', () => {
  const scriptFor = (count: number): void =>
    db.reset({
      'beta_brokerages:select': { data: { free_deal_limit: 10 }, error: null },
      'beta_signups:count': { count, error: null },
    });

  it('returns claimed, remaining and the brokerage limit', async () => {
    scriptFor(4);
    const res = await betaCount(new Request('http://localhost/x'), slugParams('acme'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 4, remaining: 6, limit: 10 });
  });

  it('never reports negative remaining once the limit is passed', async () => {
    scriptFor(12);
    const res = await betaCount(new Request('http://localhost/x'), slugParams('acme'));
    expect(await res.json()).toEqual({ claimed: 12, remaining: 0, limit: 10 });
  });

  it('returns 404 with zeros for an unknown brokerage', async () => {
    db.reset({ 'beta_brokerages:select': { data: null, error: null } });
    const res = await betaCount(new Request('http://localhost/x'), slugParams('nope'));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ claimed: 0, remaining: 0, limit: 0 });
  });

  it('returns 500 with remaining null, not a 404 with zeros, when the brokerage lookup errors', async () => {
    db.reset({ 'beta_brokerages:select': { data: null, error: { code: 'PGRST301' } } });
    const res = await betaCount(new Request('http://localhost/x'), slugParams('acme'));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ...UNAVAILABLE, limit: null });
  });

  it('returns 500 with remaining null, not "all remaining", when the count query errors', async () => {
    db.reset({
      'beta_brokerages:select': { data: { free_deal_limit: 10 }, error: null },
      'beta_signups:count': { count: null, error: { code: '57014' } },
    });
    const res = await betaCount(new Request('http://localhost/x'), slugParams('acme'));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ ...UNAVAILABLE, limit: 10 });
    expect(body.remaining).not.toBe(10);
  });

  it('returns 500 with remaining null when the database client throws', async () => {
    db.reset({ 'beta_brokerages:select': () => { throw new Error('connection reset'); } });
    const res = await betaCount(new Request('http://localhost/x'), slugParams('acme'));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ...UNAVAILABLE, limit: null });
  });
});
