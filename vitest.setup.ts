import { afterEach, beforeEach, vi } from 'vitest';

// Tests must never reach the network or real services. Secrets from the shell are removed and
// replaced with fakes before any test file imports a route (routes read some env at import time).
const SECRET_KEYS = [
  'GOOGLE_AI_API_KEY',
  'RESEND_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID',
  'NEXT_PUBLIC_APP_URL',
  'REMY_DAILY_LIMIT',
];
for (const key of SECRET_KEYS) delete process.env[key];
process.env.FROM_EMAIL = 'Test <from@example.test>';
process.env.CONTACT_TO_EMAIL = 'inbox@example.test';
process.env.YOURCASTLE_FREE_DEAL_LIMIT = '20';

beforeEach(() => {
  // Any test that needs fetch must stub it explicitly; an unstubbed call fails loudly.
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      throw new Error(`Network blocked in tests: ${String(input)}`);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
