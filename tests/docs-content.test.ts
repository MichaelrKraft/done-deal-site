import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docSections } from '../src/components/docs/content.ts';

test('section ids are unique', () => {
  const ids = docSections.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every non-placeholder section cites a source and has body copy', () => {
  for (const s of docSections.filter((x) => !x.placeholder)) {
    assert.ok(s.source, `${s.id} missing source`);
    assert.ok(s.body.length > 0, `${s.id} empty body`);
  }
});

test('placeholders carry no invented copy', () => {
  for (const s of docSections.filter((x) => x.placeholder)) assert.equal(s.body.length, 0);
});

test('docs never restate prices (billing is an owner decision)', () => {
  for (const s of docSections) assert.ok(!s.body.join(' ').includes('$'), `${s.id} contains a price`);
});
