import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Mirrors tsconfig.json "paths": { "@/*": ["./src/*"] }.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Component tests opt into jsdom per file with a `// @vitest-environment jsdom` comment.
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
});
