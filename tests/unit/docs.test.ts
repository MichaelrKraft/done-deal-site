// Pure checks for the /docs feature (a42483a). No React rendering: the section files are read as text
// because Node cannot load .tsx. These guard the wiring (ids, TOC, FAQ data), not the visuals.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { faqAnswer, faqs } from '@/data/faqs';
import { docsToc } from '@/components/docs/tocEntries';

const sectionsDir = new URL('../../src/components/docs/sections/', import.meta.url);
const sectionFiles = readdirSync(sectionsDir).filter((f) => f.endsWith('.tsx'));
const sectionIds = sectionFiles.flatMap((f) =>
  [...readFileSync(new URL(f, sectionsDir), 'utf8').matchAll(/<Section id="([^"]+)"/g)].map((m) => m[1]),
);
const docsPage = readFileSync(new URL('../../src/app/docs/page.tsx', import.meta.url), 'utf8');
const navbar = readFileSync(new URL('../../src/components/layout/Navbar.tsx', import.meta.url), 'utf8');

describe('docs table of contents', () => {
  it('a42483a: every TOC id has exactly one matching <Section id> and every section is in the TOC', () => {
    const tocIds = docsToc.map((e) => e.id);
    assert.deepEqual([...sectionIds].sort(), [...tocIds].sort());
    assert.equal(new Set(sectionIds).size, sectionIds.length, 'no section id is used twice');
  });

  it('a42483a: ids are unique, URL-safe anchors and titles are non-empty', () => {
    const ids = docsToc.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const entry of docsToc) {
      assert.match(entry.id, /^[a-z][a-z0-9-]*$/, entry.id);
      assert.ok(entry.title.trim().length > 0);
    }
  });

  it('a42483a: the docs page renders every section component, in TOC order', () => {
    const rendered = [...docsPage.matchAll(/^\s+<([A-Z]\w+) \/>$/gm)].map((m) => m[1]);
    assert.equal(rendered.length, docsToc.length);
    const importFor = (name: string) => docsPage.match(new RegExp(`import ${name} from '@/components/docs/sections/(\\w+)'`))?.[1];
    for (const name of rendered) assert.ok(importFor(name), `${name} is imported from components/docs/sections`);
    const fileIds = rendered.map((name) => {
      const file = readFileSync(new URL(`${importFor(name)}.tsx`, sectionsDir), 'utf8');
      return file.match(/<Section id="([^"]+)"/)?.[1];
    });
    assert.deepEqual(fileIds, docsToc.map((e) => e.id));
  });
});

describe('FAQ data', () => {
  it('a42483a: every FAQ has a non-empty, unique question and answer', () => {
    assert.ok(faqs.length > 0);
    for (const faq of faqs) {
      assert.equal(typeof faq.question, 'string');
      assert.equal(typeof faq.answer, 'string');
      assert.ok(faq.question.trim().length > 0 && faq.answer.trim().length > 0);
    }
    assert.equal(new Set(faqs.map((f) => f.question)).size, faqs.length);
  });

  it('a42483a: faqAnswer returns the answer, and throws on a renamed question instead of rendering blank', () => {
    assert.equal(faqAnswer(faqs[0].question), faqs[0].answer);
    assert.throws(() => faqAnswer('A question that does not exist'), /FAQ not found/);
  });

  it('a42483a: every question the docs sections look up by text still exists', () => {
    const lookups = sectionFiles.flatMap((f) =>
      [...readFileSync(new URL(f, sectionsDir), 'utf8').matchAll(/faqAnswer\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'")),
    );
    assert.ok(lookups.length > 0, 'at least one section uses faqAnswer');
    for (const q of lookups) assert.doesNotThrow(() => faqAnswer(q), q);
  });

  it('a42483a: FAQPage JSON-LD built from the FAQ data is valid JSON and cannot close the script tag', () => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })),
    };
    const html = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    assert.equal(html.includes('<'), false);
    assert.deepEqual(JSON.parse(html), jsonLd);
    // The page must keep that escaping when it builds the same string.
    assert.match(docsPage, /JSON\.stringify\(faqJsonLd\)\.replace\(\/<\/g, '\\\\u003c'\)/);
    assert.match(docsPage, /'@type': 'FAQPage'/);
  });
});

describe('docs navigation', () => {
  it('a42483a: the Navbar links to /docs', () => {
    assert.match(navbar, /\{ href: '\/docs', label: 'Docs' \}/);
  });
});
