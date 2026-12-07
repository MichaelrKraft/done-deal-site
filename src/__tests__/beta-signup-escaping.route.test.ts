import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/beta/[slug]/signup/route';
import { fakeSupabaseAdmin as db } from './helpers/supabase-fake';
import { jsonRequest, slugParams, telegramPayloads } from './helpers/http';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock('@/lib/supabase', async () => {
  const { fakeSupabaseAdmin } = await import('./helpers/supabase-fake');
  return { supabaseAdmin: fakeSupabaseAdmin, supabase: fakeSupabaseAdmin };
});
vi.mock('resend', () => ({ Resend: class { emails = { send: sendMock }; } }));

const ENDPOINT = 'http://localhost/api/beta/acme/signup';
const EVIL_BROKERAGE = 'Evil <img src=x onerror=alert(1)> & "Co"';
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  db.reset({
    'beta_brokerages:select': { data: { name: EVIL_BROKERAGE, free_deal_limit: 20, source_tag: 'acme' }, error: null },
    'beta_signups:select': { data: [], error: null },
    'beta_signups:count': { count: 0, error: null },
    'beta_signups:insert': { error: null },
  });
  sendMock.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-bot-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

async function signupAs(firstName: string, lastName = 'Lovelace'): Promise<void> {
  const res = await POST(
    jsonRequest(ENDPOINT, { firstName, lastName, email: 'ada@example.com', phone: '303-555-0100' }),
    slugParams('acme'),
  );
  expect(res.status).toBe(200);
}

function sentEmail(): { to: string[]; subject: string; html: string } {
  expect(sendMock).toHaveBeenCalledTimes(1);
  return sendMock.mock.calls[0][0] as { to: string[]; subject: string; html: string };
}

describe('POST /api/beta/[slug]/signup: user input in the welcome email HTML (unescaped input bug)', () => {
  it('escapes a script tag in the first name', async () => {
    await signupAs('<script>alert(1)</script>');
    const { html } = sentEmail();
    expect(html).toContain('Hi &lt;script&gt;alert(1)&lt;/script&gt;,');
    expect(html).not.toContain('<script>');
  });

  it('escapes quotes and ampersands in the first name', async () => {
    await signupAs(`Tom & "Jerry" O'Neil`);
    expect(sentEmail().html).toContain('Hi Tom &amp; &quot;Jerry&quot; O&#39;Neil,');
  });

  it('escapes the brokerage name that comes from the database', async () => {
    await signupAs('Ada');
    const { html } = sentEmail();
    expect(html).toContain('Evil &lt;img src=x onerror=alert(1)&gt; &amp; &quot;Co&quot;');
    expect(html).not.toContain('<img src=x');
  });

  it('sends to the signup email address only', async () => {
    await signupAs('Ada');
    expect(sentEmail().to).toEqual(['ada@example.com']);
  });

  it('keeps CR/LF out of the subject so a name cannot inject headers', async () => {
    await signupAs('Ada\r\nBcc: evil@example.com');
    const { subject } = sentEmail();
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject).toContain('Ada Bcc: evil@example.com');
  });

  it('writes the plain, unescaped name into the subject (subjects are not HTML)', async () => {
    await signupAs('Tom & Jerry');
    expect(sentEmail().subject).toContain('Tom & Jerry');
  });
});

describe('POST /api/beta/[slug]/signup: user input in the Telegram HTML (unescaped input bug)', () => {
  it('escapes names and the brokerage so Telegram does not parse them as markup', async () => {
    await signupAs('<b>Ada</b>', '<a href="x">L</a>');
    const [payload] = telegramPayloads(fetchMock);

    expect(payload.parse_mode).toBe('HTML');
    expect(payload.text).toContain('&lt;b&gt;Ada&lt;/b&gt; &lt;a href=&quot;x&quot;&gt;L&lt;/a&gt;');
    expect(payload.text).toContain('Evil &lt;img src=x onerror=alert(1)&gt; &amp; &quot;Co&quot;');
  });

  it('leaves only the message\'s own <b> heading tags as markup', async () => {
    await signupAs('<script>alert(1)</script>');
    const [payload] = telegramPayloads(fetchMock);
    const withoutHeading = payload.text.replace(/<\/?b>/g, '');
    expect(withoutHeading).not.toMatch(/[<>]/);
  });

  it('reports a free-deal spot with the number remaining', async () => {
    await signupAs('Ada');
    const [payload] = telegramPayloads(fetchMock);
    expect(payload.text).toContain('FREE DEAL');
    expect(payload.text).toContain('Spot #1');
    expect(payload.text).toContain('19 free deals remaining');
  });

  it('reports a waitlisted signup once the free deals are gone', async () => {
    db.script['beta_signups:count'] = { count: 20, error: null };
    await signupAs('Ada');
    const [payload] = telegramPayloads(fetchMock);
    expect(payload.text).toContain('Waitlisted');
    expect(payload.text).toContain('All free deals claimed');
  });
});
