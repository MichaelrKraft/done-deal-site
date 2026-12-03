import { afterEach, beforeEach, expect, vi } from 'vitest';
import { installNoNetworkGuard, takeUnmockedFetchUrls } from './helpers/no-network';

// `unstubGlobals: true` in vitest.config.ts restores this guard before every test.
installNoNetworkGuard();

/** Fake values for every env var the app reads, so real keys from the shell are never used. */
const FAKE_ENV: Record<string, string> = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://supabase.test.invalid',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
  RESEND_API_KEY: 're_test_fake_key',
  TELEGRAM_BOT_TOKEN: 'test-telegram-token',
  TELEGRAM_CHAT_ID: 'test-chat-id',
  GOOGLE_AI_API_KEY: 'test-gemini-key',
  FROM_EMAIL: 'Test Sender <sender@example.test>',
  CONTACT_TO_EMAIL: 'inbox@example.test',
  NEXT_PUBLIC_APP_URL: 'https://app.example.test',
  YOURCASTLE_FREE_DEAL_LIMIT: '20',
  REMY_DAILY_LIMIT: '1000',
};

function stubFakeEnv() {
  for (const [key, value] of Object.entries(FAKE_ENV)) vi.stubEnv(key, value);
}

// Top level as well as beforeEach: route modules read some env vars at import time.
stubFakeEnv();

beforeEach(() => {
  takeUnmockedFetchUrls();
  stubFakeEnv();
});

afterEach(() => {
  expect(takeUnmockedFetchUrls(), 'a test reached the network through an unmocked fetch').toEqual([]);
});
