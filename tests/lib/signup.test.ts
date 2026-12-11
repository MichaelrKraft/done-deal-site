import { describe, expect, it, vi } from 'vitest';
import { escapeHtml, sendTelegramNotification, validateSignup } from '@/lib/signup';
import { okResponse, validSignup } from '../helpers';

describe('escapeHtml', () => {
  it('escapes &, <, > and " (report bug 5)', () => {
    expect(escapeHtml('<a href="x">&')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;');
  });

  it('escapes & first so entities are not double-decoded', () => {
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });
});

describe('validateSignup', () => {
  it('trims fields and lowercases the email', () => {
    expect(validateSignup({ ...validSignup, firstName: '  Ada ', email: ' Ada@Example.com ' })).toEqual({
      ok: true,
      data: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '555-0100' },
    });
  });

  it.each([
    ['non-string firstName', { ...validSignup, firstName: 1 }],
    ['missing phone', { ...validSignup, phone: undefined }],
    ['whitespace-only lastName', { ...validSignup, lastName: '   ' }],
    ['firstName over 100', { ...validSignup, firstName: 'a'.repeat(101) }],
    ['email over 200', { ...validSignup, email: `${'a'.repeat(195)}@b.com` }],
    ['phone over 30', { ...validSignup, phone: '1'.repeat(31) }],
  ])('rejects %s', (_label, body) => {
    expect(validateSignup(body)).toEqual({ ok: false, error: 'All fields are required' });
  });

  it.each([null, 'string', 42, []])('rejects a non-object body (%j)', (body) => {
    expect(validateSignup(body)).toEqual({ ok: false, error: 'All fields are required' });
  });

  it('accepts fields at exactly the length caps', () => {
    const r = validateSignup({ firstName: 'a'.repeat(100), lastName: 'b', email: 'a@b.co', phone: '1'.repeat(30) });
    expect(r.ok).toBe(true);
  });

  it('rejects a malformed email', () => {
    expect(validateSignup({ ...validSignup, email: 'nope' })).toEqual({ ok: false, error: 'Invalid email format' });
  });
});

describe('sendTelegramNotification', () => {
  it('posts HTML-mode text to the bot API', async () => {
    const fetchMock = vi.fn(async () => okResponse({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await sendTelegramNotification('hi');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.telegram.org/botfake-bot-token/sendMessage');
    expect(JSON.parse(init.body as string)).toEqual({ chat_id: 'fake-chat', text: 'hi', parse_mode: 'HTML' });
  });

  it('logs a non-2xx status instead of ignoring it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({}, 400)));
    await sendTelegramNotification('hi');
    expect(console.error).toHaveBeenCalledWith('[signup] Telegram notification failed: HTTP', 400);
  });

  it('never throws on a network error and logs only the message (no token)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('boom'); }));
    await expect(sendTelegramNotification('hi')).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith('[signup] Telegram notification failed:', 'boom');
  });

  it('does nothing when Telegram is not configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await sendTelegramNotification('hi');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
