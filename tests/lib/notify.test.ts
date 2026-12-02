import { beforeEach, describe, expect, it, vi } from 'vitest';
import { escapeHtml, sendEmail, sendTelegramNotification } from '@/lib/notify';
import { jsonResponse } from '../helpers/http';

const resendSend = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: resendSend };
  },
}));

const MESSAGE = { from: 'Reme <reme@example.com>', to: ['ops@example.com'], subject: 'Hi', html: '<p>Hi</p>' };

describe('escapeHtml', () => {
  // Regression (541ef91): quotes were not escaped, so a value could break out of href="mailto:...".
  it('escapes quotes, angle brackets and ampersands', () => {
    expect(escapeHtml(`a"b'<c>&`)).toBe('a&quot;b&#39;&lt;c&gt;&amp;');
  });

  it('escapes & first, so existing entities are not double-decoded', () => {
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('Jane Doe — 303 555 0100')).toBe('Jane Doe — 303 555 0100');
  });
});

describe('sendEmail', () => {
  beforeEach(() => {
    resendSend.mockReset();
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('sends the message through Resend', async () => {
    resendSend.mockResolvedValue({ data: { id: 'email_1' }, error: null });
    await sendEmail('test', MESSAGE);
    expect(resendSend).toHaveBeenCalledWith(MESSAGE);
    expect(console.error).not.toHaveBeenCalled();
  });

  // Regression (541ef91): Resend reports failures in { error } and does not throw.
  it('logs a Resend { error } by name without throwing', async () => {
    resendSend.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: 'Invalid `to` field: ops@example.com', statusCode: 422 },
    });
    await expect(sendEmail('test', MESSAGE)).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith('[test] Resend send failed: validation_error (HTTP 422)');
    // The Resend message can echo recipient addresses, so it must not be logged.
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('ops@example.com');
  });

  it('logs and swallows a thrown error', async () => {
    resendSend.mockRejectedValue(new TypeError('fetch failed'));
    await expect(sendEmail('test', MESSAGE)).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith('[test] Resend send threw:', 'TypeError');
  });
});

describe('sendTelegramNotification', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-token');
    vi.stubEnv('TELEGRAM_CHAT_ID', '12345');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('posts an HTML-mode message to the ops chat', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    await sendTelegramNotification('test', '<b>hello</b>');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.telegram.org/botbot-token/sendMessage');
    expect(JSON.parse(String(init?.body))).toEqual({ chat_id: '12345', text: '<b>hello</b>', parse_mode: 'HTML' });
    expect(console.error).not.toHaveBeenCalled();
  });

  it('does nothing when Telegram is not configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    await sendTelegramNotification('test', 'hello');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Regression (541ef91): non-2xx replies were ignored.
  it('logs a non-2xx reply by status', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: false }, 400));
    await sendTelegramNotification('test', 'hello');
    expect(console.error).toHaveBeenCalledWith('[test] Telegram notification failed: HTTP 400');
  });

  // Regression (541ef91): a rejected fetch must resolve, not throw.
  it('resolves and logs when fetch rejects', async () => {
    fetchMock.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.telegram.org'));
    await expect(sendTelegramNotification('test', 'hello')).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(
      '[test] Telegram notification failed:',
      'getaddrinfo ENOTFOUND api.telegram.org',
    );
  });
});
