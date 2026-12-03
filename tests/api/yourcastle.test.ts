import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/yourcastle/signup/route';
import { GET } from '@/app/api/yourcastle/count/route';
import { db, inserts, isCountQuery, opArgs, type DbResult } from '../helpers/supabase-mock';
import { resendSend } from '../helpers/resend-mock';
import { fetchBody, loggedText, mockTelegramFetch, postJson, spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

const RETRY_MESSAGE = "We couldn't complete your signup just now. Please try again in a moment.";
const valid = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', phone: '303-555-0100' };

type Answers = { duplicate?: DbResult; count?: DbResult; insert?: DbResult };

function answer(answers: Answers = {}) {
  db.respond = (q) => {
    if (opArgs(q, 'insert')) return answers.insert ?? { data: null, error: null };
    if (isCountQuery(q)) return answers.count ?? { data: null, count: 4, error: null };
    return answers.duplicate ?? { data: [], error: null };
  };
}

function signup(body: unknown, headers: Record<string, string> = {}) {
  return POST(postJson('https://done-deal.test/api/yourcastle/signup', body, headers));
}

const signupInserts = () => inserts('yourcastle_signups');

describe('POST /api/yourcastle/signup', () => {
  let consoleError: ReturnType<typeof spyConsoleError>;

  beforeEach(() => {
    db.reset();
    answer();
    consoleError = spyConsoleError();
  });

  it('saves spot #5 with a free deal when 4 of 20 are claimed', async () => {
    mockTelegramFetch();
    const res = await signup(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 5, remaining: 15 });
    expect(opArgs(signupInserts()[0], 'insert')?.[0]).toMatchObject({
      first_name: 'Jane',
      email: 'jane@example.com',
      free_deal: true,
      spot_number: 5,
    });
    // This legacy route never sends a welcome email.
    expect(resendSend).not.toHaveBeenCalled();
  });

  it.each([
    [{ firstName: 5 }, 'First name is required (one line, max 100 characters)'],
    [{ phone: undefined }, 'Phone is required (one line, max 30 characters)'],
    [{ email: 'nope' }, 'Invalid email format'],
    [{ firstName: 'Jane\nDoe' }, 'First name is required (one line, max 100 characters)'],
  ])('yourcastle: field validation rejects %j (883060e)', async (patch, error) => {
    const res = await signup({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(db.queries).toEqual([]);
  });

  it('yourcastle: malformed JSON returns 400 and a body over 4 KB returns 413 (883060e)', async () => {
    expect((await signup('{nope')).status).toBe(400);
    expect((await signup({ ...valid, junk: 'x'.repeat(5000) })).status).toBe(413);
    expect(db.queries).toEqual([]);
  });

  it('yourcastle: a failed count query returns 500 and inserts nothing (883060e)', async () => {
    answer({ count: { data: null, count: null, error: { code: 'XX000', message: 'boom' } } });
    const res = await signup(valid);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: RETRY_MESSAGE });
    expect(signupInserts()).toEqual([]);
  });

  it('yourcastle: a failed duplicate check returns 500 and inserts nothing (883060e)', async () => {
    answer({ duplicate: { data: null, error: { code: 'XX000', message: 'boom' } } });
    expect((await signup(valid)).status).toBe(500);
    expect(signupInserts()).toEqual([]);
  });

  it('yourcastle: duplicate check uses the trimmed, lowercased email (883060e)', async () => {
    answer({ duplicate: { data: [{ id: 7 }], error: null } });
    const res = await signup({ ...valid, email: ' A@b.co ' });
    expect(res.status).toBe(409);
    const duplicateCheck = db.queries.find((q) => opArgs(q, 'limit'));
    expect(duplicateCheck?.ops.find((op) => op.method === 'eq')?.args).toEqual(['email', 'a@b.co']);
    expect(signupInserts()).toEqual([]);
  });

  it('yourcastle: a unique violation (23505) on insert returns 409 (883060e)', async () => {
    answer({ insert: { data: null, error: { code: '23505', message: 'duplicate key' } } });
    expect((await signup(valid)).status).toBe(409);
  });

  it('yourcastle: an insert error is logged without the row (883060e)', async () => {
    answer({ insert: { data: null, error: { code: '23502', message: 'm', details: '(jane@example.com)' } } });
    expect((await signup(valid)).status).toBe(500);
    expect(loggedText(consoleError)).not.toContain('jane@example.com');
  });

  it('yourcastle: a Telegram failure after a saved signup still returns success (883060e)', async () => {
    mockTelegramFetch(() => Promise.reject(new TypeError('fetch failed')));
    const res = await signup(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, spotNumber: 5 });
    expect(consoleError).toHaveBeenCalledWith('[yourcastle-signup] Telegram notification failed:', 'TypeError');
  });

  it('yourcastle: escapes names in the Telegram HTML message (883060e)', async () => {
    const fetchMock = mockTelegramFetch();
    await signup({ ...valid, firstName: '<b>x</b>' });
    expect((fetchBody(fetchMock) as { text: string }).text).toContain('&lt;b&gt;x&lt;/b&gt; Doe');
  });

  it('yourcastle: the 31st signup from one IP within an hour returns 429 (883060e)', async () => {
    mockTelegramFetch();
    const ip = '198.51.100.131';
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) {
      statuses.push((await signup({ ...valid, email: `agent${i}@example.com` }, { 'x-forwarded-for': ip })).status);
    }
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
    expect(signupInserts()).toHaveLength(30);
  });
});

describe('GET /api/yourcastle/count', () => {
  beforeEach(() => {
    db.reset();
    spyConsoleError();
  });

  it('returns claimed / remaining / limit', async () => {
    db.respond = () => ({ data: null, count: 4, error: null });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ claimed: 4, remaining: 16, limit: 20 });
  });

  it('yourcastle-count: a failed count returns 500 with no remaining key (883060e)', async () => {
    db.respond = () => ({ data: null, count: null, error: { code: 'XX000', message: 'boom' } });
    const res = await GET();
    expect(res.status).toBe(500);
    const body: unknown = await res.json();
    expect(body).toEqual({ error: 'Could not load the free-deal count' });
    expect(body).not.toHaveProperty('remaining');
  });
});
