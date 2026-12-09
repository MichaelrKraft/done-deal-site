import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  delete process.env.YOURCASTLE_FREE_DEAL_LIMIT;
});
vi.mock('@/lib/supabase', async () => ({
  supabaseAdmin: (await import('@/test/fake-supabase')).fakeSupabase,
}));

import { GET as betaCount } from '@/app/api/beta/[slug]/count/route';
import { GET as yourcastleCount } from '@/app/api/yourcastle/count/route';
import { scriptQueries } from '@/test/fake-supabase';

const UNAVAILABLE = { error: 'Count unavailable', claimed: null, remaining: null, limit: null };
const betaReq = () => betaCount(new Request('http://localhost/api/beta/acme/count'), {
  params: Promise.resolve({ slug: 'acme' }),
});

beforeEach(() => {
  scriptQueries();
});

describe('GET /api/beta/[slug]/count (Bug 14f0966)', () => {
  it('returns claimed/remaining/limit on success', async () => {
    scriptQueries({ data: { free_deal_limit: 20 } }, { count: 7 });
    const res = await betaReq();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 7, remaining: 13, limit: 20 });
  });

  it('remaining never goes below 0', async () => {
    scriptQueries({ data: { free_deal_limit: 20 } }, { count: 25 });
    expect(await (await betaReq()).json()).toEqual({ claimed: 25, remaining: 0, limit: 20 });
  });

  it('count query error -> 500 with remaining null, not "20 of 20 left"', async () => {
    scriptQueries({ data: { free_deal_limit: 20 } }, { count: null, error: { code: '57014' } });
    const res = await betaReq();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(UNAVAILABLE);
  });

  it('brokerage lookup error -> 500 (not a 404)', async () => {
    scriptQueries({ data: null, error: { code: '08006' } });
    const res = await betaReq();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(UNAVAILABLE);
  });

  it('unknown brokerage -> 404', async () => {
    scriptQueries({ data: null });
    expect((await betaReq()).status).toBe(404);
  });
});

describe('GET /api/yourcastle/count (Bug 14f0966)', () => {
  it('returns claimed/remaining against the default limit of 20', async () => {
    scriptQueries({ count: 5 });
    const res = await yourcastleCount();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 5, remaining: 15, limit: 20 });
  });

  it('count query error -> 500 with remaining null', async () => {
    scriptQueries({ count: null, error: { code: '57014' } });
    const res = await yourcastleCount();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(UNAVAILABLE);
  });
});
