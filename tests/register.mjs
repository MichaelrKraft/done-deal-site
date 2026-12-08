// Loaded with `node --import` by `npm test`. Lets plain Node run the app's .ts files:
// resolves the "@/" alias and extensionless imports, and swaps Supabase and Resend for
// in-memory stubs so no test can reach a real service.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const stubs = {
  '@/lib/supabase': new URL('tests/helpers/supabase-stub.ts', root).href,
  resend: new URL('tests/helpers/resend-stub.ts', root).href,
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (stubs[specifier]) return { url: stubs[specifier], shortCircuit: true };
    if (specifier === 'next/server') return nextResolve('next/server.js', context);

    const base = specifier.startsWith('@/')
      ? new URL(`src/${specifier.slice(2)}`, root)
      : specifier.startsWith('.') && context.parentURL
        ? new URL(specifier, context.parentURL)
        : null;
    if (base && !/\.[cm]?[jt]sx?$/.test(base.pathname)) {
      for (const suffix of ['.ts', '/index.ts']) {
        const candidate = new URL(base.href + suffix);
        if (existsSync(candidate)) return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});
