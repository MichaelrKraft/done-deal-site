import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { fakeSupabaseAdmin as db } from './helpers/supabase-fake';
import { flushPromises, jsonRequest, rawRequest, telegramPayloads, uniqueIp } from './helpers/http';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock('@/lib/supabase', async () => {
  const { fakeSupabaseAdmin } = await import('./helpers/supabase-fake');
  return { supabaseAdmin: fakeSupabaseAdmin, supabase: fakeSupabaseAdmin };
});
vi.mock('resend', () => ({ Resend: class { emails = { send: sendMock }; } }));

const ENDPOINT = 'http://localhost/api/contact';
const BODY = {
  name: 'Jane Doe',
  email: 'Jane@Example.com',
  phone: '303-555-0100',
  company: 'Acme',
  message: 'Hello there, I would like a demo.',
};
const fetchMock = vi.fn<typeof fetch>();
let ip: string;

function send(body: unknown = BODY, headers: Record<string, string> = {}): Promise<Response> {
  return POST(jsonRequest(ENDPOINT, body, { 'x-forwarded-for': ip, 'user-agent': 'vitest-agent', ...headers }));
}

function sentEmail(): { to: string[]; replyTo: string; subject: string; html: string } {
  expect(sendMock).toHaveBeenCalledTimes(1);
  return sendMock.mock.calls[0][0] as { to: string[]; replyTo: string; subject: string; html: string };
}

beforeEach(() => {
  ip = uniqueIp();
  db.reset({ 'contact_submissions:insert': { error: null } });
  sendMock.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/contact: success', () => {
  it('saves the submission, normalizes the email, and returns { success: true }', async () => {
    const res = await send();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(db.inserts).toEqual([
      {
        table: 'contact_submissions',
        row: {
          name: 'Jane Doe',
          email: 'jane@example.com',
          phone: '303-555-0100',
          company: 'Acme',
          message: 'Hello there, I would like a demo.',
          ip,
          user_agent: 'vitest-agent',
        },
      },
    ]);
    expect(sentEmail().replyTo).toBe('jane@example.com');
    expect(telegramPayloads(fetchMock)).toHaveLength(1);
  });

  it('accepts a submission without phone or company and stores nulls', async () => {
    const res = await send({ name: 'Jane', email: 'jane@example.com', message: 'Hi' });
    expect(res.status).toBe(200);
    expect(db.inserts[0].row).toMatchObject({ phone: null, company: null });
  });

  it('answers the honeypot field with success but saves and sends nothing', async () => {
    const res = await send({ ...BODY, website: 'http://spam.example' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(db.queries).toEqual([]);
    expect(sendMock).not.toHaveBeenCalled();
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });
});

describe('POST /api/contact: request validation', () => {
  it('returns 400 for invalid JSON', async () => {
    const res = await POST(rawRequest(ENDPOINT, '{not json', { 'x-forwarded-for': ip }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
    expect(db.queries).toEqual([]);
  });

  it.each(['null', '"a string"', '42'])('returns 400 for the non-object JSON body %s', async (raw) => {
    const res = await POST(rawRequest(ENDPOINT, raw, { 'x-forwarded-for': ip }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid body' });
  });

  it.each([
    ['a missing name', { ...BODY, name: '  ' }, 'Name is required (max 100 characters)'],
    ['a name over 100 characters', { ...BODY, name: 'n'.repeat(101) }, 'Name is required (max 100 characters)'],
    ['a bad email', { ...BODY, email: 'nope' }, 'Invalid email format'],
    ['a missing message', { ...BODY, message: '' }, 'Message is required (max 5000 characters)'],
    ['a message over 5000 characters', { ...BODY, message: 'm'.repeat(5001) }, 'Message is required (max 5000 characters)'],
    ['a phone over 30 characters', { ...BODY, phone: '1'.repeat(31) }, 'Phone exceeds 30 characters'],
    ['a company over 200 characters', { ...BODY, company: 'c'.repeat(201) }, 'Company exceeds 200 characters'],
  ])('returns 400 for %s and saves nothing', async (_label, body, error) => {
    const res = await send(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(db.inserts).toEqual([]);
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/contact: rate limit', () => {
  it('allows 5 submissions per hour per IP, then returns 429 with Retry-After', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) statuses.push((await send()).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);

    const limited = await send();
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(db.inserts).toHaveLength(5);
  });

  it('counts each client IP separately', async () => {
    for (let i = 0; i < 5; i += 1) await send();
    expect((await send()).status).toBe(429);
    expect((await send(BODY, { 'x-forwarded-for': uniqueIp() })).status).toBe(200);
  });
});

describe('POST /api/contact: user input in the notification email (unescaped input bug)', () => {
  it('escapes name, company and message HTML', async () => {
    await send({
      ...BODY,
      name: '<script>alert(1)</script>',
      company: 'Acme & <b>Sons</b>',
      message: '<img src=x onerror=alert(1)>\nSecond "line"',
    });
    const { html } = sentEmail();

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Acme &amp; &lt;b&gt;Sons&lt;/b&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('Second &quot;line&quot;');
    for (const raw of ['<script>', '<img src=x', '<b>Sons</b>']) expect(html).not.toContain(raw);
  });

  it('escapes a double quote in the email so it cannot break out of the mailto: href', async () => {
    await send({ ...BODY, email: 'a"onmouseover=x@b.co' });
    const { html } = sentEmail();

    expect(html).toContain('href="mailto:a&quot;onmouseover=x@b.co"');
    expect(html).not.toContain('mailto:a"onmouseover');
  });

  it('keeps CR/LF out of the subject so a name cannot inject headers', async () => {
    await send({ ...BODY, name: 'Jane\r\nBcc: evil@example.com' });
    const { subject } = sentEmail();
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject).toBe('New Done Deal contact: Jane Bcc: evil@example.com');
  });
});

describe('POST /api/contact: user input in the Telegram HTML', () => {
  it('escapes every field so Telegram does not parse them as markup', async () => {
    await send({ ...BODY, name: '<b>Jane</b>', company: '<i>Acme</i>', message: '<a href="x">link</a>' });
    const [payload] = telegramPayloads(fetchMock);

    expect(payload.parse_mode).toBe('HTML');
    expect(payload.text.replace(/<\/?b>/g, '')).not.toMatch(/[<>]/);
    expect(payload.text).toContain('&lt;b&gt;Jane&lt;/b&gt;');
    expect(payload.text).toContain('&lt;a href=&quot;x&quot;&gt;link&lt;/a&gt;');
  });

  it('cuts a long message to 200 characters and adds an ellipsis', async () => {
    await send({ ...BODY, message: 'x'.repeat(250) });
    const [payload] = telegramPayloads(fetchMock);
    expect(payload.text).toContain(`${'x'.repeat(200)}…`);
    expect(payload.text).not.toContain('x'.repeat(201));
  });

  it('does not add an ellipsis to a short message', async () => {
    await send({ ...BODY, message: 'short note' });
    const [payload] = telegramPayloads(fetchMock);
    expect(payload.text).toContain('short note');
    expect(payload.text).not.toContain('…');
  });
});

describe('POST /api/contact: failures', () => {
  it('returns 500 and sends no notifications when the database insert fails', async () => {
    db.reset({ 'contact_submissions:insert': { error: { code: '42P01' } } });
    const res = await send();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to save submission' });
    expect(sendMock).not.toHaveBeenCalled();
    expect(telegramPayloads(fetchMock)).toEqual([]);
  });

  it('returns a generic 500 when the database client throws', async () => {
    db.reset({ 'contact_submissions:insert': () => { throw new Error('socket hang up'); } });
    const res = await send();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Internal server error' });
  });

  it('still returns 200 when the Resend email rejects, returns an error, or throws', async () => {
    sendMock.mockRejectedValueOnce(new Error('resend down'));
    expect((await send()).status).toBe(200);

    sendMock.mockResolvedValueOnce({ data: null, error: { name: 'validation_error', message: 'bad' } });
    expect((await send()).status).toBe(200);

    sendMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    expect((await send()).status).toBe(200);
    await flushPromises();
  });

  it('still returns 200 when the Telegram request fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await send();
    await flushPromises();
    expect(res.status).toBe(200);
    expect(db.inserts).toHaveLength(1);
  });

  it('stores a null ip when the client IP is unknown', async () => {
    const res = await POST(jsonRequest(ENDPOINT, BODY));
    expect(res.status).toBe(200);
    expect(db.inserts[0].row).toMatchObject({ ip: null });
  });
});
