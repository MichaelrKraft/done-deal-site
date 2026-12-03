import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/beta/[slug]/count/route';
import { db, type DbResult } from '../helpers/supabase-mock';
import { spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

function answer({ brokerage, count }: { brokerage?: DbResult; count?: DbResult }) {
  db.respond = (q) =>
    q.table === 'beta_brokerages'
      ? brokerage ?? { data: { free_deal_limit: 20 }, error: null }
      : count ?? { data: null, count: 4, error: null };
}

function getCount(slug: string) {
  return GET(new Request(`https://done-deal.test/api/beta/${encodeURIComponent(slug)}/count`), {
    params: Promise.resolve({ slug }),
  });
}

describe('GET /api/beta/[slug]/count', () => {
  let consoleError: ReturnType<typeof spyConsoleError>;

  beforeEach(() => {
    db.reset();
    consoleError = spyConsoleError();
  });

  it('returns claimed / remaining / limit', async () => {
    answer({});
    const res = await getCount('yourcastle');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 4, remaining: 16, limit: 20 });
  });

  it('never reports a negative remaining count', async () => {
    answer({ count: { data: null, count: 25, error: null } });
    expect(await (await getCount('yourcastle')).json()).toEqual({ claimed: 25, remaining: 0, limit: 20 });
  });

  it('beta-count: a failed count returns 500 with no remaining key, not "20 left" (883060e)', async () => {
    answer({ count: { data: null, count: null, error: { code: 'XX000', message: 'boom' } } });
    const res = await getCount('yourcastle');
    expect(res.status).toBe(500);
    const body: unknown = await res.json();
    expect(body).toEqual({ error: 'Could not load the free-deal count' });
    expect(body).not.toHaveProperty('remaining');
    expect(consoleError).toHaveBeenCalledWith('[beta-count] Count failed:', 'XX000', 'boom');
  });

  it('beta-count: a null count without an error is also a 500 (883060e)', async () => {
    answer({ count: { data: null, count: null, error: null } });
    expect((await getCount('yourcastle')).status).toBe(500);
  });

  it('beta-count: a failed brokerage lookup returns 500, not 404 (883060e)', async () => {
    answer({ brokerage: { data: null, error: { code: 'XX000', message: 'boom' } } });
    const res = await getCount('yourcastle');
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Could not load the free-deal count' });
  });

  it('beta-count: an unknown brokerage returns 404 (883060e)', async () => {
    answer({ brokerage: { data: null, error: null } });
    const res = await getCount('nope-not-real');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Brokerage not found' });
  });

  it('beta-count: an invalid slug returns 404 before any query (883060e)', async () => {
    const res = await getCount('BAD SLUG');
    expect(res.status).toBe(404);
    expect(db.queries).toEqual([]);
  });
});
