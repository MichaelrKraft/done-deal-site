import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { postJson, jsonResponse, uniqueIp } from '../helpers/http';
import { fail, ok, queueTables } from '../helpers/supabase';

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: db }));

const resendSend = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: resendSend };
  },
}));

// next/server's after() throws outside a Next request scope; run the task and keep its promise.
const afterTasks = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (task: () => unknown) => {
    afterTasks.push(Promise.resolve().then(task));
  },
}));

async function flushAfter(): Promise<void> {
  await Promise.all(afterTasks.splice(0));
}

const ENDPOINT = 'http://localhost/api/contact';
const VALID = {
  name: 'Jane Doe',
  email: 'Jane@Example.com',
  phone: '303-555-0100',
  company: 'Acme Realty',
  message: 'Hi, I would like a demo.',
};
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  db.from.mockReset();
  resendSend.mockReset();
  resendSend.mockResolvedValue({ data: { id: 'email_1' }, error: null });
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  afterTasks.length = 0;
});

describe('POST /api/contact', () => {
  it('saves a valid submission, then emails and messages the team', async () => {
    const insert = ok(null);
    queueTables(db.from, { contact_submissions: [insert] });

    const res = await POST(postJson(ENDPOINT, VALID, '198.51.100.9'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(insert.argsOf('insert')).toEqual([[{
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '303-555-0100',
      company: 'Acme Realty',
      message: 'Hi, I would like a demo.',
      ip: '198.51.100.9',
      user_agent: null,
    }]]);

    expect(afterTasks).toHaveLength(2);
    await flushAfter();
    expect(resendSend).toHaveBeenCalledTimes(1);
    expect(resendSend.mock.calls[0][0]).toMatchObject({ replyTo: 'jane@example.com', subject: 'New Done Deal contact: Jane Doe' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('api.telegram.org');
  });

  // Regression (541ef91): a quote in the email address could break out of href="mailto:...".
  it('escapes quotes in the notification email', async () => {
    queueTables(db.from, { contact_submissions: [ok(null)] });

    const res = await POST(postJson(ENDPOINT, { ...VALID, email: 'a"onmouseover="x@example.com', name: '<b>Eve</b>' }));
    expect(res.status).toBe(200);
    await flushAfter();

    const html = String((resendSend.mock.calls[0][0] as { html: string }).html);
    expect(html).toContain('href="mailto:a&quot;onmouseover=&quot;x@example.com"');
    expect(html).toContain('&lt;b&gt;Eve&lt;/b&gt;');
    expect(html).not.toContain('<b>Eve</b>');
  });

  // Regression (541ef91): a null JSON body returned 500.
  it('returns 400 for a null body', async () => {
    const res = await POST(postJson(ENDPOINT, 'null'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid request body' });
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON and for an array body', async () => {
    expect((await POST(postJson(ENDPOINT, '{not json'))).status).toBe(400);
    expect((await POST(postJson(ENDPOINT, [VALID]))).status).toBe(400);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('returns the specific validation message', async () => {
    const res = await POST(postJson(ENDPOINT, { ...VALID, phone: '1'.repeat(31) }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Phone exceeds 30 characters' });
  });

  it('rejects a malformed email', async () => {
    const res = await POST(postJson(ENDPOINT, { ...VALID, email: 'jane-at-example' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid email format' });
  });

  it('pretends success for a filled honeypot and saves nothing', async () => {
    const res = await POST(postJson(ENDPOINT, { ...VALID, website: 'http://spam.example' }));
    expect(res.status).toBe(200);
    expect(db.from).not.toHaveBeenCalled();
    expect(afterTasks).toHaveLength(0);
  });

  it('returns 500 and sends nothing when the insert fails, logging only code and message', async () => {
    queueTables(db.from, {
      contact_submissions: [fail('new row violates check constraint', '23514')],
    });

    const res = await POST(postJson(ENDPOINT, VALID));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to save submission' });
    expect(afterTasks).toHaveLength(0);
    expect(console.error).toHaveBeenCalledWith(
      '[contact] Supabase insert failed:',
      '23514',
      'new row violates check constraint',
    );
  });

  // Regression (541ef91): a Resend { error } was silently ignored.
  it('still returns 200 and logs when Resend reports an error', async () => {
    queueTables(db.from, { contact_submissions: [ok(null)] });
    resendSend.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad', statusCode: 422 } });

    const res = await POST(postJson(ENDPOINT, VALID));
    expect(res.status).toBe(200);
    await flushAfter();
    expect(console.error).toHaveBeenCalledWith('[contact] Resend send failed: validation_error (HTTP 422)');
  });

  it('rate-limits a sixth submission from the same IP within an hour', async () => {
    const ip = uniqueIp();
    queueTables(db.from, { contact_submissions: Array.from({ length: 5 }, () => ok(null)) });
    for (let i = 0; i < 5; i += 1) {
      expect((await POST(postJson(ENDPOINT, VALID, ip))).status).toBe(200);
    }

    const res = await POST(postJson(ENDPOINT, VALID, ip));
    expect(res.status).toBe(429);
    expect(db.from).toHaveBeenCalledTimes(5);
  });
});
