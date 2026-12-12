import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendEmail, sendTelegram } from '@/lib/notify';
import { logDbError } from '@/lib/db-error';

const { sendMock, resendCtor } = vi.hoisted(() => ({ sendMock: vi.fn(), resendCtor: vi.fn() }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
    constructor(key: string | undefined) {
      resendCtor(key);
    }
  },
}));

const fetchMock = vi.fn();
const payload = { from: 'a@example.test', to: ['b@example.test'], subject: 's', html: '<p>x</p>' };

beforeEach(() => {
  fetchMock.mockReset();
  sendMock.mockReset();
  resendCtor.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const loggedText = () => JSON.stringify(vi.mocked(console.error).mock.calls);

describe('sendTelegram', () => {
  it('does nothing and returns false when the bot is not configured', async () => {
    expect(await sendTelegram('t', 'hi')).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts an HTML-mode message to the Telegram API and returns true', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
    vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await sendTelegram('t', '<b>hi</b>')).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.telegram.org/botfake-token/sendMessage');
    expect(JSON.parse(init.body as string)).toEqual({ chat_id: 'fake-chat', text: '<b>hi</b>', parse_mode: 'HTML' });
  });

  it('returns false on an HTTP error, logging the status but never the token', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
    vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
    fetchMock.mockResolvedValue(new Response('{}', { status: 400 }));
    expect(await sendTelegram('t', 'hi')).toBe(false);
    expect(loggedText()).toContain('HTTP 400');
    expect(loggedText()).not.toContain('fake-token');
  });

  it('never throws on a network failure or timeout, and does not log the token or message', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'fake-token');
    vi.stubEnv('TELEGRAM_CHAT_ID', 'fake-chat');
    fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED https://api.telegram.org/botfake-token/x'));
    await expect(sendTelegram('t', 'secret message body')).resolves.toBe(false);
    expect(console.error).toHaveBeenCalled();
    expect(loggedText()).not.toContain('fake-token');
    expect(loggedText()).not.toContain('secret message body');
  });
});

describe('sendEmail', () => {
  it('sends through Resend with the API key and returns true on success', async () => {
    vi.stubEnv('RESEND_API_KEY', 'fake-resend-key');
    sendMock.mockResolvedValue({ data: { id: 'e1' }, error: null });
    expect(await sendEmail('t', payload)).toBe(true);
    expect(resendCtor).toHaveBeenCalledWith('fake-resend-key');
    expect(sendMock).toHaveBeenCalledWith(payload);
  });

  it('returns false and logs when Resend reports an error in the result (it does not throw)', async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', statusCode: 422, message: 'invalid recipient jane@example.com' },
    });
    expect(await sendEmail('t', payload)).toBe(false);
    expect(loggedText()).toContain('validation_error');
    expect(loggedText()).toContain('422');
    expect(loggedText()).not.toContain('jane@example.com');
  });

  it('returns false instead of throwing when send rejects', async () => {
    sendMock.mockRejectedValue(new Error('socket hang up'));
    await expect(sendEmail('t', payload)).resolves.toBe(false);
    expect(console.error).toHaveBeenCalled();
  });
});

describe('logDbError', () => {
  it('logs the tag, step, code and message only, never details (they can echo row values)', () => {
    const err = { code: '23505', message: 'duplicate key', details: 'Key (email)=(jane@example.com) already exists.' };
    logDbError('beta-signup', 'insert', err);
    expect(console.error).toHaveBeenCalledWith('[beta-signup] insert failed:', '23505', 'duplicate key');
    expect(loggedText()).not.toContain('jane@example.com');
  });

  it('logs a null error (a "successful" query with an unusable result) with placeholders', () => {
    logDbError('t', 'count', null);
    expect(console.error).toHaveBeenCalledWith('[t] count failed:', 'no-code', 'null result');
  });
});
