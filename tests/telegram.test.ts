import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendTelegramNotification } from '../src/lib/telegram.ts';

const TOKEN = 'secret-bot-token';

function withEnv(fn: () => Promise<void>) {
  return async () => {
    const prev = { t: process.env.TELEGRAM_BOT_TOKEN, c: process.env.TELEGRAM_CHAT_ID };
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    process.env.TELEGRAM_CHAT_ID = '42';
    try {
      await fn();
    } finally {
      for (const [k, v] of [['TELEGRAM_BOT_TOKEN', prev.t], ['TELEGRAM_CHAT_ID', prev.c]] as const) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  };
}

test('no-ops (no fetch) when Telegram is not configured', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  const prev = { t: process.env.TELEGRAM_BOT_TOKEN, c: process.env.TELEGRAM_CHAT_ID };
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  try {
    await sendTelegramNotification('hi');
  } finally {
    if (prev.t !== undefined) process.env.TELEGRAM_BOT_TOKEN = prev.t;
    if (prev.c !== undefined) process.env.TELEGRAM_CHAT_ID = prev.c;
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

// Regression: a Telegram failure after a saved signup used to surface as a 500 ("signup failed") to the visitor.
test('never throws when fetch rejects, and never logs the bot token', withEnv(async () => {
  const logged: unknown[][] = [];
  const realFetch = globalThis.fetch;
  const realError = console.error;
  globalThis.fetch = async () => { throw Object.assign(new Error(`failed https://api.telegram.org/bot${TOKEN}/x`), { name: 'FetchError' }); };
  console.error = (...a: unknown[]) => { logged.push(a); };
  try {
    await assert.doesNotReject(sendTelegramNotification('hi'));
  } finally {
    globalThis.fetch = realFetch;
    console.error = realError;
  }
  assert.equal(logged.length, 1);
  assert.ok(!JSON.stringify(logged).includes(TOKEN));
}));

test('never throws on a non-OK Telegram response', withEnv(async () => {
  const realFetch = globalThis.fetch;
  const realError = console.error;
  console.error = () => {};
  globalThis.fetch = async () => new Response('bad', { status: 400 });
  try {
    await assert.doesNotReject(sendTelegramNotification('hi'));
  } finally {
    globalThis.fetch = realFetch;
    console.error = realError;
  }
}));
