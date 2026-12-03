import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { db, inserts, opArgs } from '../helpers/supabase-mock';
import { resendSend, sentEmail } from '../helpers/resend-mock';
import { fetchBody, flushPromises, loggedText, mockTelegramFetch, postJson, spyConsoleError } from '../helpers/http';

vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'));
vi.mock('resend', () => import('../helpers/resend-mock'));

const URL_ = 'https://done-deal.test/api/contact';
const valid = {
  name: 'Jane Doe',
  email: 'Jane@Example.com',
  phone: '303-555-0100',
  company: 'Acme Realty',
  message: 'Hello\nI would like a demo.',
};

function contact(body: unknown, headers: Record<string, string> = {}) {
  return POST(postJson(URL_, body, headers));
}

describe('POST /api/contact', () => {
  let consoleError: ReturnType<typeof spyConsoleError>;

  beforeEach(() => {
    db.reset();
    resendSend.mockResolvedValue({ data: { id: 'email_1' }, error: null });
    consoleError = spyConsoleError();
  });

  describe('request body (03e387a)', () => {
    it('contact: malformed JSON returns 400, not 500 (03e387a)', async () => {
      const res = await contact('{oops');
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'Request body must be valid JSON' });
      expect(db.queries).toEqual([]);
    });

    it.each(['null', '[]'])('contact: JSON %s body returns 400 (03e387a)', async (body) => {
      const res = await contact(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'Request body must be a JSON object' });
    });

    it('contact: body over 16 KB returns 413 (03e387a)', async () => {
      const res = await contact({ ...valid, message: 'x'.repeat(17_000) });
      expect(res.status).toBe(413);
      expect(db.queries).toEqual([]);
      expect(resendSend).not.toHaveBeenCalled();
    });
  });

  describe('validation (03e387a)', () => {
    it.each(['name', 'phone', 'company'] as const)(
      'contact: newline in single-line field %s returns 400 (03e387a)',
      async (field) => {
        const res = await contact({ ...valid, [field]: 'a\nb' });
        expect(res.status).toBe(400);
        expect(db.queries).toEqual([]);
      },
    );

    it('contact: name with a newline cannot reach the email subject (03e387a)', async () => {
      const res = await contact({ ...valid, name: 'Jane\nBcc: victim@example.com' });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'Name is required (one line, max 100 characters)' });
      expect(resendSend).not.toHaveBeenCalled();
    });

    it('accepts a multi-line message', async () => {
      mockTelegramFetch();
      const res = await contact(valid);
      expect(res.status).toBe(200);
      expect(opArgs(inserts('contact_submissions')[0], 'insert')?.[0]).toMatchObject({
        message: 'Hello\nI would like a demo.',
      });
    });

    it.each([
      [{ name: '' }, 'Name is required (one line, max 100 characters)'],
      [{ email: 'not-an-email' }, 'Invalid email format'],
      [{ message: '   ' }, 'Message is required (max 5000 characters)'],
      [{ phone: '1'.repeat(31) }, 'Phone must be one line, max 30 characters'],
      [{ company: 'c'.repeat(201) }, 'Company must be one line, max 200 characters'],
    ])('rejects %j with 400', async (patch, error) => {
      const res = await contact({ ...valid, ...patch });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error });
    });
  });

  describe('happy path', () => {
    it('saves the normalized submission, then sends the email and Telegram ping', async () => {
      const fetchMock = mockTelegramFetch();
      const res = await contact({ ...valid, name: '  Jane Doe  ' }, {
        'x-forwarded-for': '203.0.113.9',
        'user-agent': 'vitest',
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: true });

      const [row] = opArgs(inserts('contact_submissions')[0], 'insert') ?? [];
      expect(row).toEqual({
        name: 'Jane Doe',
        email: 'jane@example.com',
        phone: '303-555-0100',
        company: 'Acme Realty',
        message: 'Hello\nI would like a demo.',
        ip: '203.0.113.9',
        user_agent: 'vitest',
      });

      const email = sentEmail();
      expect(email.to).toEqual(['inbox@example.test']);
      expect(email.replyTo).toBe('jane@example.com');
      expect(email.subject).toBe('New Done Deal contact: Jane Doe');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('treats empty optional phone and company as missing', async () => {
      mockTelegramFetch();
      const res = await contact({ ...valid, phone: '', company: '' });
      expect(res.status).toBe(200);
      expect(opArgs(inserts('contact_submissions')[0], 'insert')?.[0]).toMatchObject({ phone: null, company: null });
    });

    it('answers a filled honeypot with success and saves nothing', async () => {
      const res = await contact({ ...valid, website: 'http://spam.example' });
      expect(res.status).toBe(200);
      expect(db.queries).toEqual([]);
      expect(resendSend).not.toHaveBeenCalled();
    });
  });

  describe('escaping (03e387a)', () => {
    it('contact: escapes HTML and quotes in the notification email body (03e387a)', async () => {
      mockTelegramFetch();
      const res = await contact({
        name: '<b>Jane</b>',
        email: 'x"onclick="alert(1)"@e.co',
        phone: '<i>1</i>',
        company: "O'Brien & Co",
        message: '<script>alert("x")</script>',
      });
      expect(res.status).toBe(200);

      const { html } = sentEmail();
      expect(html).toContain('href="mailto:x&quot;onclick=&quot;alert(1)&quot;@e.co"');
      expect(html).not.toContain('onclick="');
      expect(html).toContain('&lt;b&gt;Jane&lt;/b&gt;');
      expect(html).toContain('&lt;i&gt;1&lt;/i&gt;');
      expect(html).toContain('O&#39;Brien &amp; Co');
      expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('<b>Jane');
    });

    it('escapes user values in the Telegram HTML message', async () => {
      const fetchMock = mockTelegramFetch();
      await contact({ ...valid, name: '<b>Jane</b>', message: 'a < b & c' });
      const body = fetchBody(fetchMock) as { text: string; parse_mode: string };
      expect(body.parse_mode).toBe('HTML');
      expect(body.text).toContain('&lt;b&gt;Jane&lt;/b&gt;');
      expect(body.text).toContain('a &lt; b &amp; c');
      expect(body.text).not.toContain('<b>Jane');
    });
  });

  describe('downstream failures (03e387a)', () => {
    it('contact: a Resend failure still returns success once the insert succeeded (03e387a)', async () => {
      mockTelegramFetch();
      resendSend.mockResolvedValue({ data: null, error: { name: 'validation_error', statusCode: 422 } });
      const res = await contact(valid);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: true });
      expect(inserts('contact_submissions')).toHaveLength(1);

      await flushPromises();
      const resendLogs = consoleError.mock.calls.filter((args) => args[0] === '[contact] Resend send failed:');
      expect(resendLogs).toEqual([['[contact] Resend send failed:', 'validation_error', 422]]);
      expect(loggedText(consoleError)).not.toContain('jane@example.com');
    });

    it('contact: a thrown Resend error is logged by name only and the response is still 200 (03e387a)', async () => {
      mockTelegramFetch();
      resendSend.mockRejectedValue(new Error('network down for jane@example.com'));
      const res = await contact(valid);
      expect(res.status).toBe(200);
      await flushPromises();
      expect(consoleError).toHaveBeenCalledWith('[contact] Resend send failed:', 'Error');
      expect(loggedText(consoleError)).not.toContain('jane@example.com');
    });

    it('contact: a Telegram failure after a saved submission still returns 200 (03e387a)', async () => {
      mockTelegramFetch(() => Promise.reject(new TypeError('fetch failed')));
      const res = await contact(valid);
      expect(res.status).toBe(200);
      await flushPromises();
      expect(consoleError).toHaveBeenCalledWith('[contact] Telegram notification failed:', 'TypeError');
    });

    it('contact: a Supabase insert error returns 500 with no PII in the console (03e387a)', async () => {
      db.respond = () => ({
        data: null,
        error: { code: '23502', message: 'm', details: 'Failing row contains (x@y.co, Jane Doe, 303-555-0100)' },
      });
      const res = await contact({ ...valid, email: 'x@y.co' });
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: 'Failed to save submission' });

      expect(consoleError).toHaveBeenCalledWith('[contact] Supabase insert failed:', '23502', 'm');
      const logged = loggedText(consoleError);
      expect(logged).not.toContain('x@y.co');
      expect(logged).not.toContain('Jane Doe');
      expect(logged).not.toContain('303-555-0100');
      // Nothing is sent for a submission that was not saved.
      expect(resendSend).not.toHaveBeenCalled();
    });
  });

  describe('rate limit', () => {
    it('allows 5 submissions per IP per hour, then returns 429', async () => {
      mockTelegramFetch();
      const ip = '198.51.100.77';
      const statuses: number[] = [];
      for (let i = 0; i < 6; i++) {
        statuses.push((await contact({ ...valid, email: `u${i}@example.com` }, { 'x-forwarded-for': ip })).status);
      }
      expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
      expect(inserts('contact_submissions')).toHaveLength(5);
    });
  });
});
