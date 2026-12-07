import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { sendTelegramNotification } from '@/lib/telegram';

const TOKEN = 'test-bot-token-123';
const CHAT_ID = '987654';
const SECRET_TEXT = 'New signup: Jane Doe jane@example.com';

const fetchMock = vi.fn<typeof fetch>();
let errorSpy: MockInstance<typeof console.error>;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', TOKEN);
  vi.stubEnv('TELEGRAM_CHAT_ID', CHAT_ID);
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

function loggedText(): string {
  return JSON.stringify(errorSpy.mock.calls);
}

describe('sendTelegramNotification (signup returned 500 after the row was saved)', () => {
  it('posts an HTML-mode message to the bot API with the chat id', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));

    await sendTelegramNotification('test', SECRET_TEXT);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ chat_id: CHAT_ID, text: SECRET_TEXT, parse_mode: 'HTML' });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('gives the request a 5 second timeout', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');

    await sendTelegramNotification('test', SECRET_TEXT);

    expect(timeoutSpy).toHaveBeenCalledWith(5000);
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('resolves, never rejects, when fetch rejects with a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(sendTelegramNotification('test', SECRET_TEXT)).resolves.toBeUndefined();
  });

  it('resolves when the request times out', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    await expect(sendTelegramNotification('test', SECRET_TEXT)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalledWith('[test] Telegram notification failed:', 'TimeoutError');
  });

  it('resolves when fetch rejects with something that is not an Error', async () => {
    fetchMock.mockRejectedValue('boom');
    await expect(sendTelegramNotification('test', SECRET_TEXT)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalledWith('[test] Telegram notification failed:', 'unknown');
  });

  it('resolves and logs only the status when Telegram answers non-OK', async () => {
    fetchMock.mockResolvedValue(new Response('{"description":"chat not found"}', { status: 400 }));

    await expect(sendTelegramNotification('test', SECRET_TEXT)).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalledWith('[test] Telegram notification non-OK:', 400);
    expect(loggedText()).not.toContain('chat not found');
  });

  it('never logs the bot token or the message text (it holds PII) on failure', async () => {
    fetchMock.mockRejectedValue(new Error(`request to https://api.telegram.org/bot${TOKEN}/sendMessage failed`));

    await sendTelegramNotification('test', SECRET_TEXT);

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(loggedText()).not.toContain(TOKEN);
    expect(loggedText()).not.toContain('jane@example.com');
    expect(loggedText()).not.toContain('Jane');
  });

  it.each([
    ['TELEGRAM_BOT_TOKEN', ''],
    ['TELEGRAM_CHAT_ID', ''],
  ])('skips the request quietly when %s is not set', async (name, value) => {
    vi.stubEnv(name, value);

    await expect(sendTelegramNotification('test', SECRET_TEXT)).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
