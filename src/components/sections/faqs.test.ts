import { describe, expect, it } from 'vitest';
import { faqPageJsonLd, faqs, getFaqAnswer, jsonLdString } from '@/components/sections/faqs';

// Questions the /docs sections look up (src/components/docs/sections/*.tsx).
const DOCS_QUESTIONS = [
  'What is Done Deal?',
  'How does the AI transaction coordinator work?',
  'What types of transactions does Done Deal support?',
  'How long does it take to set up?',
  'Can I manage multiple transactions at once?',
  'Is my data secure?',
  'Is there a free trial?',
  'What happens if something goes wrong or a deadline is missed?',
];

describe('getFaqAnswer', () => {
  it('Task 6/7: resolves every question /docs uses', () => {
    for (const q of DOCS_QUESTIONS) expect(getFaqAnswer(q).length).toBeGreaterThan(0);
  });

  it('Task 7: throws on an unknown question so /docs fails loudly', () => {
    expect(() => getFaqAnswer('Not a real question?')).toThrow('FAQ question not found');
  });
});

describe('faqPageJsonLd', () => {
  it('Task 6: builds a FAQPage with one Question per FAQ', () => {
    const ld = faqPageJsonLd(faqs);
    expect(ld['@context']).toBe('https://schema.org');
    expect(ld['@type']).toBe('FAQPage');
    expect(ld.mainEntity).toHaveLength(10);
    expect(ld.mainEntity[0]).toEqual({
      '@type': 'Question',
      name: faqs[0].question,
      acceptedAnswer: { '@type': 'Answer', text: faqs[0].answer },
    });
  });
});

describe('jsonLdString', () => {
  it('Task 6: escapes "<" so answer text cannot close the <script> tag', () => {
    const data = { text: '</script><script>alert(1)</script>' };
    const out = jsonLdString(data);
    expect(out).not.toContain('<');
    expect(out).toContain('\\u003c/script>');
    expect(JSON.parse(out)).toEqual(data);
  });
});
