import { describe, expect, it, vi } from 'vitest';
import { sendTelegramNotification } from '@/lib/telegram';
import { fetchBody, loggedText, mockTelegramFetch, spyConsoleError } from '../helpers/http';

describe('sendTelegramNotification (883060e)', () => {
  it('resolves without throwing when fetch rejects, and logs only the error name', async () => {
    const consoleError = spyConsoleError();
    mockTelegramFetch(() => Promise.reject(new TypeError('fetch failed: secret-detail')));
    await expect(sendTelegramNotification('Jane <jane@example.com>', 't')).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalledWith('[t] Telegram notification failed:', 'TypeError');
    expect(loggedText(consoleError)).not.toContain('jane@example.com');
  });

  it('logs the HTTP status when Telegram rejects the message', async () => {
    const consoleError = spyConsoleError();
    mockTelegramFetch(async () => new Response('{"ok":false,"description":"Bad Request"}', { status: 400 }));
    await sendTelegramNotification('x', 't');
    expect(consoleError).toHaveBeenCalledWith('[t] Telegram notification failed: HTTP 400');
  });

  it('logs a timeout by name', async () => {
    const consoleError = spyConsoleError();
    mockTelegramFetch(() => Promise.reject(new DOMException('timed out', 'TimeoutError')));
    await sendTelegramNotification('x', 't');
    expect(consoleError).toHaveBeenCalledWith('[t] Telegram notification failed:', 'TimeoutError');
  });

  it('posts HTML-mode JSON to the bot with a timeout signal', async () => {
    const fetchMock = mockTelegramFetch();
    await sendTelegramNotification('<b>hi</b>', 't');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.telegram.org/bottest-telegram-token/sendMessage');
    expect(init?.method).toBe('POST');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(fetchBody(fetchMock)).toEqual({ chat_id: 'test-chat-id', text: '<b>hi</b>', parse_mode: 'HTML' });
  });

  it('does nothing when the bot token or chat id is missing', async () => {
    const fetchMock = mockTelegramFetch();
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    await sendTelegramNotification('x', 't');
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-telegram-token');
    vi.stubEnv('TELEGRAM_CHAT_ID', '');
    await sendTelegramNotification('x', 't');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
