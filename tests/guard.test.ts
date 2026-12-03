import { describe, expect, it } from 'vitest';
import { takeUnmockedFetchUrls } from './helpers/no-network';

describe('no-network guard', () => {
  it('replaces fetch with a function that throws "unmocked fetch: <url>"', () => {
    expect(() => fetch('https://example.test/x')).toThrow('unmocked fetch: https://example.test/x');
    takeUnmockedFetchUrls();
  });

  it('records every blocked URL so the afterEach check can fail the test', () => {
    expect(() => fetch(new URL('https://example.test/a'))).toThrow('unmocked fetch');
    expect(() => fetch(new Request('https://example.test/b'))).toThrow('unmocked fetch');
    // Drain the list here, or this test's own afterEach check would (correctly) fail it.
    expect(takeUnmockedFetchUrls()).toEqual(['https://example.test/a', 'https://example.test/b']);
  });

  it('stubs env vars with fake values', () => {
    expect(process.env.GOOGLE_AI_API_KEY).toBe('test-gemini-key');
    expect(process.env.TELEGRAM_BOT_TOKEN).toBe('test-telegram-token');
    expect(process.env.SUPABASE_SERVICE_ROLE_KEY).toBe('test-service-role-key');
  });
});
