import { beforeEach, vi } from 'vitest';

// Safety net: no test may reach the network (Telegram, Gemini, Resend, Supabase).
// Tests that need a response stub fetch themselves; anything unstubbed fails loudly.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('Network is disabled in tests'))),
  );
  // Routes log failures on purpose; keep the test output readable.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
