import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DocsPage from '@/app/docs/page';
import Toc from '@/components/docs/Toc';
import { DOCS_FAQ, type DocsFaq } from '@/components/docs/faq';

const EXPECTED_IDS = [
  'overview',
  'getting-started',
  'daily-workflow',
  'transactions',
  'deadlines',
  'documents',
  'vendors',
  'parties',
  'compliance',
  'integrations',
  'security',
  'pricing',
  'support',
];

// Server-render only (no browser): effects such as scroll-spy do not run.
const pageHtml = renderToStaticMarkup(createElement(DocsPage));
const tocHtml = renderToStaticMarkup(createElement(Toc));

const matches = (html: string, re: RegExp) => Array.from(html.matchAll(re), (m) => m[1]);
const decode = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const visibleText = decode(pageHtml.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ''));

describe('docs page sections and table of contents', () => {
  const sectionIds = matches(pageHtml, /<section id="([^"]+)"/g);
  const tocIds = Array.from(new Set(matches(tocHtml, /href="#([^"]+)"/g)));

  it('renders the 13 section ids, each once', () => {
    expect(sectionIds).toHaveLength(13);
    expect(new Set(sectionIds).size).toBe(13);
    expect([...sectionIds].sort()).toEqual([...EXPECTED_IDS].sort());
  });

  it('lists the same 13 ids in the TOC (every link has a target, every section a link)', () => {
    expect([...tocIds].sort()).toEqual([...sectionIds].sort());
  });

  it('lists the TOC in the same order the sections appear on the page (scroll-spy depends on it)', () => {
    expect(tocIds).toEqual(sectionIds);
  });

  it('gives every section an h2 with an anchor link to itself', () => {
    for (const id of sectionIds) expect(pageHtml).toContain(`href="#${id}"`);
    expect(pageHtml.split('<h2').length - 1).toBe(13);
  });

  it('renders the TOC twice: collapsible on mobile and sticky on desktop', () => {
    expect(tocHtml).toContain('<details');
    expect(tocHtml.split('aria-label="Documentation sections"')).toHaveLength(3);
  });

  it('links the pricing section to the home page pricing anchor and states no prices', () => {
    expect(pageHtml).toContain('href="/#pricing"');
    const pricing = pageHtml.slice(pageHtml.indexOf('<section id="pricing"'), pageHtml.indexOf('<section id="support"'));
    expect(pricing).not.toMatch(/\$\s?\d/);
  });
});

describe('docs FAQ copy', () => {
  const faqSource = readFileSync(new URL('../../sections/FAQ.tsx', import.meta.url), 'utf8');
  const literal = faqSource.match(/const faqs = (\[[\s\S]*?\n\]);/)?.[1];
  const siteFaqs = literal ? (runInNewContext(`(${literal})`) as DocsFaq[]) : [];

  it('can read the source FAQ list from FAQ.tsx', () => {
    expect(siteFaqs).toHaveLength(10);
  });

  it('copies 7 entries, each verbatim (question and answer) from FAQ.tsx', () => {
    const docs = Object.values(DOCS_FAQ);
    expect(docs).toHaveLength(7);
    for (const entry of docs) {
      expect(siteFaqs).toContainEqual({ question: entry.question, answer: entry.answer });
    }
  });

  it('leaves out the billing and price claims (free trial, human TC cost)', () => {
    for (const { question, answer } of Object.values(DOCS_FAQ)) {
      expect(`${question} ${answer}`).not.toMatch(/\$\d|free trial|credit card|per transaction/i);
    }
    const included = new Set(Object.values(DOCS_FAQ).map((f) => f.question));
    const omitted = siteFaqs.filter((f) => !included.has(f.question));
    expect(omitted.map((f) => f.question)).toEqual(
      expect.arrayContaining(['Is there a free trial?', expect.stringMatching(/human transaction coordinator/)]),
    );
  });

  it('shows every FAQ entry visibly on the page', () => {
    for (const { question, answer } of Object.values(DOCS_FAQ)) {
      expect(visibleText).toContain(question);
      expect(visibleText).toContain(answer);
    }
  });
});

describe('docs FAQPage JSON-LD', () => {
  const raw = matches(pageHtml, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);

  it('is a single, parseable FAQPage with exactly the visible entries', () => {
    expect(raw).toHaveLength(1);
    const data = JSON.parse(raw[0]) as {
      '@type': string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
      Object.values(DOCS_FAQ).map((f) => [f.question, f.answer]),
    );
  });

  it('cannot be broken out of with a "<" in the data', () => {
    expect(raw[0]).not.toContain('<');
  });
});
