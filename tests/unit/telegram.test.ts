import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { fetchCalls, resetNet, stubFetch } from '../helpers/net';
import { sendTelegramNotification } from '@/lib/telegram';

const SECRET_TOKEN = 'test-bot-token-123';

beforeEach(() => {
  process.env.TELEGRAM_BOT_TOKEN = SECRET_TOKEN;
  process.env.TELEGRAM_CHAT_ID = '42';
});

afterEach(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  resetNet();
  mock.restoreAll();
});

describe('sendTelegramNotification', () => {
  it('does nothing when the bot token or chat id is not configured', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    await sendTelegramNotification('hi', 't');
    assert.equal(fetchCalls.length, 0);
  });

  it('5bf16e5: posts an HTML message to the owner chat with a timeout signal', async () => {
    stubFetch(() => Response.json({ ok: true }));
    await sendTelegramNotification('<b>hi</b>', 't');
    assert.equal(fetchCalls.length, 1);
    const [call] = fetchCalls;
    assert.equal(call.url, `https://api.telegram.org/bot${SECRET_TOKEN}/sendMessage`);
    assert.deepEqual(JSON.parse(call.body ?? ''), { chat_id: '42', text: '<b>hi</b>', parse_mode: 'HTML' });
    assert.ok(call.signal instanceof AbortSignal);
  });

  it('5bf16e5: never throws on a network failure, and the log does not leak the bot token', async () => {
    const errors = mock.method(console, 'error', () => {});
    stubFetch(() => {
      throw new TypeError('fetch failed');
    });
    await assert.doesNotReject(sendTelegramNotification('hi', 'tag'));
    assert.equal(errors.mock.callCount(), 1);
    assert.equal(JSON.stringify(errors.mock.calls[0].arguments).includes(SECRET_TOKEN), false);
  });

  it('5bf16e5: a non-OK Telegram reply is logged (status only), not silently ignored', async () => {
    const errors = mock.method(console, 'error', () => {});
    stubFetch(() => Response.json({ ok: false }, { status: 403 }));
    await sendTelegramNotification('hi', 'tag');
    assert.deepEqual(errors.mock.calls[0].arguments, ['[tag] Telegram notification non-OK:', 403]);
  });
});
