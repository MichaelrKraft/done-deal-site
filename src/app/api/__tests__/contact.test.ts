import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { fakeDb } from '../../../test-utils/fake-supabase';
import { jsonPost, rawPost, readJson, uniqueIp } from '../../../test-utils/http';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));
vi.mock('resend', () => ({ Resend: class { emails = { send: sendMock }; } }));
vi.mock('@/lib/supabase', async () => {
  const { fakeDb } = await import('../../../test-utils/fake-supabase');
  return { supabaseAdmin: fakeDb.client };
});

const fetchMock = vi.fn();
const URL_ = 'http://localhost/api/contact';
const valid = { name: 'Jane Doe', email: 'Jane@Example.com', message: 'Please call me.' };

const sentHtml = () => (sendMock.mock.calls[0][0] as { html: string }).html;
const telegramText = () => JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string).text as string;

beforeEach(() => {
  fakeDb.reset();
  fakeDb.script('contact_submissions.insert', { error: null });
  sendMock.mockReset();
  sendMock.mockResolvedValue({ data: { id: 'e1' }, error: null });
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/contact', () => {
  it('saves a valid submission, emails the inbox and pings Telegram', async () => {
    const res = await POST(jsonPost(URL_, { ...valid, phone: ' 555-0100 ', company: 'Acme' }, { 'x-forwarded-for': '203.0.113.9', 'user-agent': 'vitest' }));
    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ success: true });
    expect(fakeDb.inserts('contact_submissions')).toEqual([
      { name: 'Jane Doe', email: 'jane@example.com', phone: '555-0100', company: 'Acme', message: 'Please call me.', ip: '203.0.113.9', user_agent: 'vitest' },
    ]);
    await vi.waitFor(() => expect(sendMock).toHaveBeenCalledTimes(1));
    expect(sendMock.mock.calls[0][0]).toMatchObject({ to: ['inbox@example.test'], replyTo: 'jane@example.com' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it('stores a null ip when the client IP is unknown', async () => {
    const req = new Request(URL_, { method: 'POST', body: JSON.stringify(valid) });
    await POST(req);
    expect(fakeDb.inserts('contact_submissions')[0]).toMatchObject({ ip: null });
  });

  it('silently accepts a honeypot fill without saving or emailing', async () => {
    const res = await POST(jsonPost(URL_, { ...valid, website: 'http://spam.example' }));
    expect(res.status).toBe(200);
    expect(fakeDb.calls).toHaveLength(0);
    expect(sendMock).not.toHaveBeenCalled();
  });

  describe('bad input (400, nothing saved)', () => {
    it.each(['{oops', '', 'null', '[]', '"x"', '7'])('rejects body %j', async (raw) => {
      const res = await POST(rawPost(URL_, raw));
      expect(res.status).toBe(400);
      expect(fakeDb.calls).toHaveLength(0);
    });

    it.each([
      ['missing name', { ...valid, name: '' }],
      ['bad email', { ...valid, email: 'nope' }],
      ['missing message', { ...valid, message: '' }],
      ['CRLF in name (subject-line injection)', { ...valid, name: 'Jane\r\nBcc: victim@example.com' }],
      ['newline in phone', { ...valid, phone: '555\n0100' }],
      ['newline in company', { ...valid, company: 'Acme\nInc' }],
      ['oversized message', { ...valid, message: 'a'.repeat(5001) }],
    ])('rejects %s with a specific error', async (_label, body) => {
      const res = await POST(jsonPost(URL_, body));
      expect(res.status).toBe(400);
      expect(typeof (await readJson(res)).error).toBe('string');
      expect(fakeDb.calls).toHaveLength(0);
      expect(sendMock).not.toHaveBeenCalled();
    });
  });

  it('returns 429 with Retry-After after 5 submissions from one IP in an hour', async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 5; i++) {
      expect((await POST(jsonPost(URL_, valid, { 'x-forwarded-for': ip }))).status).toBe(200);
    }
    const blocked = await POST(jsonPost(URL_, valid, { 'x-forwarded-for': ip }));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).not.toBeNull();
    expect(fakeDb.inserts('contact_submissions')).toHaveLength(5);
  });

  it('returns 500 (and sends no email) when the insert fails, without leaking the DB message', async () => {
    fakeDb.script('contact_submissions.insert', { error: { code: '42P01', message: 'relation "x" does not exist', details: 'jane@example.com' } });
    const res = await POST(jsonPost(URL_, valid));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await readJson(res))).not.toContain('relation');
    expect(sendMock).not.toHaveBeenCalled();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('jane@example.com');
  });

  it('returns 500 when the database client throws', async () => {
    fakeDb.reset(); // unscripted insert rejects
    expect((await POST(jsonPost(URL_, valid))).status).toBe(500);
  });

  it('still returns 200 when both email and Telegram fail after the submission is saved', async () => {
    sendMock.mockResolvedValue({ data: null, error: { name: 'rate_limit_exceeded', statusCode: 429, message: 'x' } });
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await POST(jsonPost(URL_, valid));
    expect(res.status).toBe(200);
    expect(fakeDb.inserts('contact_submissions')).toHaveLength(1);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
  });

  it('still returns 200 when Resend throws', async () => {
    sendMock.mockRejectedValue(new Error('network down'));
    expect((await POST(jsonPost(URL_, valid))).status).toBe(200);
  });

  describe('HTML escaping in the notification email', () => {
    it('escapes name, phone, company and message', async () => {
      await POST(jsonPost(URL_, { ...valid, name: '<script>alert(1)</script>', phone: '<b>1</b>', company: '<i>Co</i>', message: '<img src=x onerror=alert(1)>' }));
      await vi.waitFor(() => expect(sendMock).toHaveBeenCalled());
      const html = sentHtml();
      expect(html).not.toMatch(/<script>alert|<b>1<|<i>Co<|<img src=x/);
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    });

    it('escapes a double quote in the email so it cannot break out of the mailto: href', async () => {
      const email = 'x"onmouseover="alert(1)@evil.com';
      expect((await POST(jsonPost(URL_, { ...valid, email }))).status).toBe(200);
      await vi.waitFor(() => expect(sendMock).toHaveBeenCalled());
      const html = sentHtml();
      expect(html).toContain('href="mailto:x&quot;onmouseover=&quot;alert(1)@evil.com"');
      expect(html).not.toContain('"onmouseover="');
    });
  });

  it('escapes Telegram HTML and truncates long messages to 200 characters', async () => {
    await POST(jsonPost(URL_, { ...valid, name: '<b>Eve</b>', message: `<u>${'a'.repeat(300)}` }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const text = telegramText();
    expect(text).toContain('&lt;b&gt;Eve&lt;/b&gt;');
    expect(text).not.toContain('<u>');
    expect(text).toContain('…');
    expect(text.length).toBeLessThan(500);
  });
});
