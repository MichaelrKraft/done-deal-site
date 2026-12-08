import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { captureConsoleError, readJson } from '../helpers/net';
import { fakeDb, type DbCall, type DbResult } from '../helpers/supabase-stub';
import { GET as betaCount } from '@/app/api/beta/[slug]/count/route';

process.env.YOURCASTLE_FREE_DEAL_LIMIT = '20';
const { GET: yourcastleCount } = await import('@/app/api/yourcastle/count/route');

const params = { params: Promise.resolve({ slug: 'acme' }) };
const getBeta = () => betaCount(new Request('http://localhost/api/beta/acme/count'), params);

function betaDb(opts: { limit?: number; count?: number | null; override?: (c: DbCall) => DbResult | undefined }) {
  const { limit = 5, count = 0, override } = opts;
  fakeDb.respond = (c) => {
    const custom = override?.(c);
    if (custom) return custom;
    if (c.table === 'beta_brokerages') return { data: { free_deal_limit: limit } };
    return { count };
  };
}

beforeEach(() => {
  captureConsoleError();
});

afterEach(() => {
  fakeDb.reset();
  mock.restoreAll();
});

describe('GET /api/beta/[slug]/count', () => {
  it('reports claimed, remaining and limit', async () => {
    betaDb({ limit: 5, count: 3 });
    assert.deepEqual(await readJson(await getBeta()), { claimed: 3, remaining: 2, limit: 5 });
  });

  it('never reports a negative remaining when signups exceed the limit', async () => {
    betaDb({ limit: 5, count: 9 });
    assert.deepEqual(await readJson(await getBeta()), { claimed: 9, remaining: 0, limit: 5 });
  });

  it('e82967a: a Supabase error on the count returns 500 and does NOT claim all spots are open', async () => {
    betaDb({ override: (c) => (c.head ? { count: null, error: { code: 'XX000', message: 'db down' } } : undefined) });
    const res = await getBeta();
    const body = await readJson(res);
    assert.equal(res.status, 500);
    assert.equal('remaining' in body, false);
    assert.equal('claimed' in body, false);
  });

  it('e82967a: a null count with no error is also a 500, not zero claimed', async () => {
    betaDb({ count: null });
    assert.equal((await getBeta()).status, 500);
  });

  it('e82967a: a brokerage lookup error is a 500, not a 404 "does not exist"', async () => {
    betaDb({ override: (c) => (c.table === 'beta_brokerages' ? { error: { code: 'XX000', message: 'db down' } } : undefined) });
    assert.equal((await getBeta()).status, 500);
  });

  it('an unknown brokerage is a 404 with zeroed numbers', async () => {
    fakeDb.respond = () => ({ data: null });
    const res = await getBeta();
    assert.equal(res.status, 404);
    assert.deepEqual(await readJson(res), { claimed: 0, remaining: 0, limit: 0 });
  });

  it('filters the count by the requested slug', async () => {
    betaDb({});
    await getBeta();
    assert.deepEqual(fakeDb.calls.at(-1)?.filters, [['brokerage_slug', 'acme']]);
  });
});

describe('GET /api/yourcastle/count', () => {
  it('reports claimed, remaining and the 20-spot limit', async () => {
    fakeDb.respond = () => ({ count: 4 });
    assert.deepEqual(await readJson(await yourcastleCount()), { claimed: 4, remaining: 16, limit: 20 });
  });

  it('e82967a: a Supabase error returns 500 and does NOT report claimed 0 / remaining 20', async () => {
    fakeDb.respond = () => ({ count: null, error: { code: 'XX000', message: 'db down' } });
    const res = await yourcastleCount();
    const body = await readJson(res);
    assert.equal(res.status, 500);
    assert.equal('remaining' in body, false);
    assert.equal('claimed' in body, false);
  });

  it('e82967a: a null count with no error returns 500', async () => {
    fakeDb.respond = () => ({ count: null });
    assert.equal((await yourcastleCount()).status, 500);
  });

  it('never reports a negative remaining', async () => {
    fakeDb.respond = () => ({ count: 25 });
    assert.deepEqual(await readJson(await yourcastleCount()), { claimed: 25, remaining: 0, limit: 20 });
  });
});
