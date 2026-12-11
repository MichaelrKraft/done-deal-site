import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
    // Fake values override anything in the shell or .env.local, so no test can use a real key.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: 'https://fake.supabase.test',
      SUPABASE_SERVICE_ROLE_KEY: 'fake-service-key',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'fake-anon-key',
      RESEND_API_KEY: 're_fake',
      GOOGLE_AI_API_KEY: 'fake-google-key',
      TELEGRAM_BOT_TOKEN: 'fake-bot-token',
      TELEGRAM_CHAT_ID: 'fake-chat',
      FROM_EMAIL: 'Test <test@example.test>',
      CONTACT_TO_EMAIL: 'inbox@example.test',
      NEXT_PUBLIC_APP_URL: 'https://app.example.test',
      YOURCASTLE_FREE_DEAL_LIMIT: '20',
    },
  },
});
