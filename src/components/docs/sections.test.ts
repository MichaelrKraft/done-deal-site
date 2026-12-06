import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOC_SECTIONS } from './sections.ts';

test('docs section ids are unique, URL-safe anchors', () => {
  const ids = DOC_SECTIONS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('docs sections all have a title', () => {
  for (const s of DOC_SECTIONS) assert.ok(s.title.trim().length > 0);
});
