import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Lints files with the repo's eslint.config.mjs and returns "rule: message" per problem. */
async function lintProblems(files: string[]): Promise<Record<string, string[]>> {
  const results = await new ESLint({ cwd: ROOT }).lintFiles(files);
  return Object.fromEntries(
    results.map((r) => [r.filePath.slice(ROOT.length), r.messages.map((m) => `${m.ruleId}: ${m.message}`)]),
  );
}

describe('lint regressions', () => {
  it('DotGrid: eslint reports 0 problems, no react-hooks/immutability error (888ccde)', async () => {
    expect(await lintProblems(['src/components/DotGrid.tsx'])).toEqual({ 'src/components/DotGrid.tsx': [] });
  }, 60_000);

  it('Testimonials: eslint reports 0 problems, no <img> warning (161e955)', async () => {
    expect(await lintProblems(['src/components/sections/Testimonials.tsx'])).toEqual({
      'src/components/sections/Testimonials.tsx': [],
    });
  }, 60_000);

  it('contact page: eslint reports 0 problems, no unused catch variable (03e387a)', async () => {
    expect(await lintProblems(['src/app/contact/page.tsx'])).toEqual({ 'src/app/contact/page.tsx': [] });
  }, 60_000);
});
