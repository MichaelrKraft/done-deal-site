import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// next.config.ts uses __dirname, which plain ESM Node lacks; Next provides it when it loads the file.
(globalThis as { __dirname?: string }).__dirname = process.cwd();
const { default: nextConfig } = await import('../../next.config');

describe('next.config security headers', () => {
  it('4edc121: every path gets nosniff, SAMEORIGIN framing, strict referrer and a Permissions-Policy that keeps the microphone', async () => {
    const rules = await nextConfig.headers?.();
    assert.ok(rules, 'headers() is defined');
    const rule = rules.find((r) => r.source === '/:path*');
    assert.ok(rule, 'a catch-all header rule exists');
    const headers = Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
    assert.equal(headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(headers['X-Frame-Options'], 'SAMEORIGIN');
    assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
    assert.match(headers['Permissions-Policy'], /microphone=\(self\)/);
    assert.match(headers['Permissions-Policy'], /camera=\(\)/);
  });

  it('keeps the existing yourcastle and exprealty redirects', async () => {
    const redirects = await nextConfig.redirects?.();
    assert.deepEqual(
      redirects?.map((r) => [r.source, r.destination]),
      [['/yourcastle', '/beta/yourcastle'], ['/exprealty', '/beta/exprealty']],
    );
  });
});
