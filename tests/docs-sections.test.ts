import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOCS_SECTIONS } from '../src/lib/docs-sections.ts';
import { faqs } from '../src/lib/faqs.ts';

const page = readFileSync(new URL('../src/app/docs/page.tsx', import.meta.url), 'utf8');

test('docs section ids are unique, URL-safe anchors', () => {
  const ids = DOCS_SECTIONS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test('every non-placeholder section has a body wired in docs/page.tsx; placeholders carry a summary', () => {
  for (const s of DOCS_SECTIONS) {
    if (s.placeholder) assert.ok(s.summary && s.summary.length > 0, `${s.id} needs a sourced summary`);
    else assert.match(page, new RegExp(`(^|\\s)['"]?${s.id}['"]?:\\s`, 'm'), `${s.id} missing from BODIES`);
  }
});

test('docs IA keeps the owner-specified order anchors', () => {
  assert.equal(DOCS_SECTIONS[0].id, 'overview');
  assert.equal(DOCS_SECTIONS.at(-1)?.id, 'support');
  assert.equal(DOCS_SECTIONS.length, 13);
});

test('shared FAQ data is non-empty and complete (feeds FAQPage JSON-LD)', () => {
  assert.equal(faqs.length, 10);
  for (const f of faqs) assert.ok(f.question.endsWith('?') && f.answer.length > 20);
});
