import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/beta/[slug]/signup/route';
import { db, inserts, isCountQuery, opArgs, type DbQuery, type DbResult } from '../helpers/supabase-mock';
import { resendSend, sentEmail } from '../helpers/resend-mock';
import { fetchBody, flushPromises, loggedText, mockTelegramFetch, postJson, spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

const RETRY_MESSAGE = "We couldn't complete your signup just now. Please try again in a moment.";
const valid = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', phone: '303-555-0100' };

type Answers = { brokerage?: DbResult; duplicate?: DbResult; count?: DbResult; insert?: DbResult };

/** Answers the route's four queries: brokerage lookup, duplicate check, count, insert. */
function answer(answers: Answers = {}) {
  db.respond = (q: DbQuery) => {
    if (q.table === 'beta_brokerages') {
      return answers.brokerage ?? { data: { name: 'Your Castle', free_deal_limit: 20, source_tag: 'yc-2026' }, error: null };
    }
    if (opArgs(q, 'insert')) return answers.insert ?? { data: null, error: null };
    if (isCountQuery(q)) return answers.count ?? { data: null, count: 4, error: null };
    return answers.duplicate ?? { data: [], error: null };
  };
}

function signup(body: unknown, { slug = 'yourcastle', headers = {} }: { slug?: string; headers?: Record<string, string> } = {}) {
  return POST(postJson(`https://done-deal.test/api/beta/${encodeURIComponent(slug)}/signup`, body, headers), {
    params: Promise.resolve({ slug }),
  });
}

const signupInserts = () => inserts('beta_signups');

describe('POST /api/beta/[slug]/signup', () => {
  let consoleError: ReturnType<typeof spyConsoleError>;

  beforeEach(() => {
    db.reset();
    answer();
    resendSend.mockResolvedValue({ data: { id: 'email_1' }, error: null });
    consoleError = spyConsoleError();
  });

  describe('input checks (883060e)', () => {
    it('beta: an invalid slug returns 404 before any query (883060e)', async () => {
      const res = await signup(valid, { slug: 'BAD SLUG' });
      expect(res.status).toBe(404);
      expect(db.queries).toEqual([]);
    });

    it('beta: malformed JSON returns 400 (883060e)', async () => {
      expect((await signup('{nope')).status).toBe(400);
    });

    it('beta: a body over 4 KB returns 413 (883060e)', async () => {
      const res = await signup({ ...valid, junk: 'x'.repeat(5000) });
      expect(res.status).toBe(413);
      expect(db.queries).toEqual([]);
    });

    it('beta: a numeric firstName returns 400, not a .trim() crash (883060e)', async () => {
      const res = await signup({ ...valid, firstName: 5 });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'First name is required (one line, max 100 characters)' });
      expect(db.queries).toEqual([]);
    });

    it.each([
      [{ phone: undefined }, 'Phone is required (one line, max 30 characters)'],
      [{ email: 'nope' }, 'Invalid email format'],
      [{ lastName: 'Doe\nInjected' }, 'Last name is required (one line, max 100 characters)'],
      [{ firstName: 'a'.repeat(101) }, 'First name is required (one line, max 100 characters)'],
    ])('beta: field validation rejects %j (883060e)', async (patch, error) => {
      const res = await signup({ ...valid, ...patch });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error });
      expect(db.queries).toEqual([]);
    });
  });

  describe('happy path', () => {
    it('saves spot #5 with a free deal when 4 of 20 are claimed', async () => {
      mockTelegramFetch();
      const res = await signup(valid);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: true, gotFreeDeal: true, spotNumber: 5, remaining: 15 });
      expect(opArgs(signupInserts()[0], 'insert')?.[0]).toEqual({
        brokerage_slug: 'yourcastle',
        first_name: 'Jane',
        last_name: 'Doe',
        email: 'jane@example.com',
        phone: '303-555-0100',
        free_deal: true,
        spot_number: 5,
        source: 'yc-2026',
      });
      expect(sentEmail().to).toEqual(['jane@example.com']);
    });

    it('waitlists once every free deal is claimed', async () => {
      mockTelegramFetch();
      answer({ count: { data: null, count: 20, error: null } });
      const res = await signup(valid);
      expect(await res.json()).toEqual({ success: true, gotFreeDeal: false, spotNumber: 21, remaining: 0 });
      expect(sentEmail().subject).toBe("You're on the list, Jane — Done Deal beta");
    });
  });

  describe('escaping (883060e)', () => {
    it('beta: escapes the first name and brokerage name in the welcome email (883060e)', async () => {
      mockTelegramFetch();
      answer({ brokerage: { data: { name: 'Acme <img src=x onerror=alert(1)>', free_deal_limit: 20, source_tag: 's' }, error: null } });
      const res = await signup({ ...valid, firstName: '<a href="https://evil">x</a>' });
      expect(res.status).toBe(200);

      const { html, subject } = sentEmail();
      expect(html).toContain('Hi &lt;a href=&quot;https://evil&quot;&gt;x&lt;/a&gt;,');
      expect(html).not.toContain('<a href="https://evil"');
      expect(html).toContain('Acme &lt;img src=x onerror=alert(1)&gt;');
      expect(html).not.toContain('<img');
      // The subject is plain text, so it keeps the raw value.
      expect(subject).toBe('You claimed a free deal, <a href="https://evil">x</a> — welcome to Done Deal');
    });

    it('beta: escapes every user value in the Telegram HTML message (883060e)', async () => {
      const fetchMock = mockTelegramFetch();
      answer({ brokerage: { data: { name: 'A&B <Realty>', free_deal_limit: 20, source_tag: 's' }, error: null } });
      await signup({ ...valid, firstName: '<b>', lastName: 'O\'Neil', phone: '<1>' });
      const { text } = fetchBody(fetchMock) as { text: string };
      expect(text).toContain('A&amp;B &lt;Realty&gt;');
      expect(text).toContain('&lt;b&gt; O&#39;Neil');
      expect(text).toContain('&lt;1&gt;');
    });
  });

  describe('database errors (883060e)', () => {
    it('beta: a failed count query returns 500 and inserts nothing, not spot #1 (883060e)', async () => {
      answer({ count: { data: null, count: null, error: { code: 'XX000', message: 'boom' } } });
      const res = await signup(valid);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: RETRY_MESSAGE });
      expect(signupInserts()).toEqual([]);
      expect(resendSend).not.toHaveBeenCalled();
    });

    it('beta: a null count without an error is also treated as a failure (883060e)', async () => {
      answer({ count: { data: null, count: null, error: null } });
      expect((await signup(valid)).status).toBe(500);
      expect(signupInserts()).toEqual([]);
    });

    it('beta: a failed duplicate check returns 500 and inserts nothing (883060e)', async () => {
      answer({ duplicate: { data: null, error: { code: 'XX000', message: 'boom' } } });
      const res = await signup(valid);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: RETRY_MESSAGE });
      expect(signupInserts()).toEqual([]);
    });

    it('beta: a failed brokerage lookup returns 500, not "Invalid brokerage" (883060e)', async () => {
      answer({ brokerage: { data: null, error: { code: 'XX000', message: 'boom' } } });
      const res = await signup(valid);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: RETRY_MESSAGE });
      expect(signupInserts()).toEqual([]);
    });

    it('returns 404 for an unknown or inactive brokerage', async () => {
      answer({ brokerage: { data: null, error: null } });
      const res = await signup(valid, { slug: 'nope-not-real' });
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'Invalid brokerage' });
    });

    it('logs an insert failure by code and message only, never the row (883060e)', async () => {
      answer({ insert: { data: null, error: { code: '23502', message: 'm', details: 'Failing row contains (jane@example.com)' } } });
      const res = await signup(valid);
      expect(res.status).toBe(500);
      expect(consoleError).toHaveBeenCalledWith('[beta-signup] Insert failed:', '23502', 'm');
      expect(loggedText(consoleError)).not.toContain('jane@example.com');
    });
  });

  describe('duplicates (883060e)', () => {
    it('beta: duplicate check uses the trimmed, lowercased email despite spaces and case (883060e)', async () => {
      mockTelegramFetch();
      await signup({ ...valid, email: ' A@b.co ' });
      const duplicateCheck = db.queries.find((q) => q.table === 'beta_signups' && opArgs(q, 'limit'));
      const emailFilter = duplicateCheck?.ops.find((op) => op.method === 'eq' && op.args[0] === 'email');
      expect(emailFilter?.args[1]).toBe('a@b.co');
      expect(opArgs(signupInserts()[0], 'insert')?.[0]).toMatchObject({ email: 'a@b.co' });
    });

    it('beta: an existing signup for the normalized email returns 409 and inserts nothing (883060e)', async () => {
      answer({ duplicate: { data: [{ id: 1 }], error: null } });
      const res = await signup({ ...valid, email: '  JANE@Example.COM ' });
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
      expect(signupInserts()).toEqual([]);
    });

    it('beta: a unique violation (23505) on insert returns 409, not 500 (883060e)', async () => {
      answer({ insert: { data: null, error: { code: '23505', message: 'duplicate key' } } });
      const res = await signup(valid);
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: 'This email has already claimed a spot.' });
    });
  });

  describe('notifications after a saved signup (883060e)', () => {
    it('beta: a Telegram network failure after a saved signup still returns success (883060e)', async () => {
      mockTelegramFetch(() => Promise.reject(new TypeError('fetch failed')));
      const res = await signup(valid);
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ success: true, spotNumber: 5 });
      expect(consoleError).toHaveBeenCalledWith('[beta-signup] Telegram notification failed:', 'TypeError');
    });

    it('beta: a Telegram HTTP 400 after a saved signup still returns success (883060e)', async () => {
      mockTelegramFetch(async () => new Response('{}', { status: 400 }));
      const res = await signup(valid);
      expect(res.status).toBe(200);
      expect(consoleError).toHaveBeenCalledWith('[beta-signup] Telegram notification failed: HTTP 400');
    });

    it('beta: a failed welcome email is logged without PII and the signup still succeeds (883060e)', async () => {
      mockTelegramFetch();
      resendSend.mockResolvedValue({ data: null, error: { name: 'validation_error', statusCode: 422 } });
      const res = await signup(valid);
      expect(res.status).toBe(200);
      await flushPromises();
      expect(consoleError).toHaveBeenCalledWith('[beta-signup] Welcome email failed:', 'validation_error', 422);
      expect(loggedText(consoleError)).not.toContain('jane@example.com');
    });
  });

  describe('rate limit (883060e)', () => {
    it('beta: the 31st signup from one IP within an hour returns 429 (883060e)', async () => {
      mockTelegramFetch();
      const ip = '198.51.100.31';
      const statuses: number[] = [];
      for (let i = 0; i < 31; i++) {
        const res = await signup({ ...valid, email: `agent${i}@example.com` }, { headers: { 'x-forwarded-for': ip } });
        statuses.push(res.status);
      }
      expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
      expect(statuses[30]).toBe(429);
      expect(signupInserts()).toHaveLength(30);
    });
  });
});
