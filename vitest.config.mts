import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// TEST_SRC_ROOT points `@/` at another checkout of src/ (used to prove a regression test fails
// against pre-fix code). Unset in normal runs.
const srcRoot = process.env.TEST_SRC_ROOT ?? fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  // Never load .env.local: it is a symlink to production keys.
  envDir: false,
  resolve: { alias: { '@': srcRoot } },
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
