import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DocsPage from '@/app/docs/page';
import Toc from '@/components/docs/Toc';
import { SUPPORT_EMAIL } from '@/components/docs/Callout';
import { docSections } from '@/components/docs/sections';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { faqs } from '@/lib/faqs';
import { plans } from '@/lib/pricing';

// The sections marked "Real + placeholder" in the Feature Agent's report.
const PLACEHOLDER_SECTIONS = ['documents', 'vendors', 'parties', 'compliance', 'integrations'];

/** Undoes React's text escaping so rendered text can be compared with source strings. */
function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function allMatches(html: string, re: RegExp): string[] {
  return [...html.matchAll(re)].map((m) => m[1]);
}

describe('/docs page (d82c24d)', () => {
  let html: string;

  beforeAll(() => {
    html = renderToStaticMarkup(<DocsPage />);
  });

  it('renders all 13 sections with unique ids, in table-of-contents order', () => {
    const sectionIds = allMatches(html, /<section id="([^"]+)"/g);
    expect(sectionIds).toHaveLength(13);
    expect(new Set(sectionIds).size).toBe(13);
    expect(sectionIds).toEqual(docSections.map((s) => s.id));
  });

  it('has no duplicate id attributes anywhere on the page', () => {
    const ids = allMatches(html, /\sid="([^"]+)"/g);
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(duplicates).toEqual([]);
  });

  it('every TOC entry points at an existing section, in order, in both the mobile and desktop menus', () => {
    const navs = allMatches(html, /<nav aria-label="Documentation sections"[^>]*>([\s\S]*?)<\/nav>/g);
    expect(navs).toHaveLength(2);
    const sectionIds = allMatches(html, /<section id="([^"]+)"/g);
    for (const nav of navs) {
      const targets = allMatches(nav, /href="#([^"]+)"/g);
      expect(targets).toEqual(sectionIds);
    }
  });

  // Bare href="#" is excluded: the Footer's Privacy Policy and Terms links are pre-existing
  // placeholders with no page to point at yet (listed in the report as needing Mike).
  it('every in-page #anchor on the page resolves to an id', () => {
    const ids = new Set(allMatches(html, /\sid="([^"]+)"/g));
    const anchors = allMatches(html, /href="#([^"]+)"/g);
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors.filter((a) => !ids.has(a))).toEqual([]);
  });

  it('each section heading is labelled and linked to its own section', () => {
    for (const { id, label } of docSections) {
      expect(html).toContain(`<section id="${id}" aria-labelledby="${id}-heading"`);
      expect(html).toContain(`id="${id}-heading"`);
      expect(html).toContain(`aria-label="Link to the ${label.replace(/&/g, '&amp;')} section"`);
    }
  });

  describe('FAQPage JSON-LD', () => {
    function jsonLd(): { '@type': string; mainEntity: { name: string; acceptedAnswer: { text: string } }[] } {
      const scripts = allMatches(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
      expect(scripts).toHaveLength(1);
      return JSON.parse(scripts[0]);
    }

    it('lists every FAQ, and each Q&A matches the visible FAQ text exactly', () => {
      const data = jsonLd();
      expect(data['@type']).toBe('FAQPage');
      const structured = data.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]);

      const supportHtml = html.slice(html.indexOf('<section id="support"'));
      const visible = [...supportHtml.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [
        decodeEntities(m[1]),
        decodeEntities(m[2]),
      ]);

      expect(visible).toHaveLength(faqs.length);
      expect(structured).toEqual(visible);
      expect(structured).toEqual(faqs.map((f) => [f.question, f.answer]));
    });

    it('cannot break out of the script tag (no raw "<" in the JSON)', () => {
      const raw = allMatches(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)[0];
      expect(raw).not.toContain('<');
    });
  });

  it('shows the prices from src/lib/pricing.ts', () => {
    for (const plan of Object.values(plans)) {
      expect(html).toContain(plan.price);
      expect(decodeEntities(html)).toContain(plan.name);
    }
  });
});

describe('/docs sections (d82c24d)', () => {
  it.each(docSections.map((s) => [s.id, s] as const))('%s renders on its own without throwing', (_id, { Content }) => {
    expect(renderToStaticMarkup(<Content />).length).toBeGreaterThan(0);
  });

  it('placeholder sections render the placeholder callout, and only those', () => {
    const withPlaceholder = docSections
      .filter(({ Content }) => renderToStaticMarkup(<Content />).includes('Coming soon'))
      .map((s) => s.id);
    expect(withPlaceholder.sort()).toEqual([...PLACEHOLDER_SECTIONS].sort());
  });

  it.each(PLACEHOLDER_SECTIONS)('the %s placeholder names its topic and the support address', (id) => {
    const section = docSections.find((s) => s.id === id);
    expect(section).toBeDefined();
    const markup = renderToStaticMarkup(section ? <section.Content /> : null);
    expect(markup).toContain(`href="mailto:${SUPPORT_EMAIL}"`);
    expect(markup).toMatch(/for current details on [^<.]+\./);
  });
});

describe('Toc (d82c24d)', () => {
  it('marks the first item current before any scrolling and links every item', () => {
    const items = docSections.map(({ id, label }) => ({ id, label }));
    const markup = renderToStaticMarkup(<Toc items={items} />);
    expect(allMatches(markup, /href="#([^"]+)"/g)).toEqual([...items.map((i) => i.id), ...items.map((i) => i.id)]);
    expect(allMatches(markup, /href="#([^"]+)" aria-current="location"/g)).toEqual(['overview', 'overview']);
  });

  it('renders an empty list without crashing', () => {
    expect(renderToStaticMarkup(<Toc items={[]} />)).not.toContain('aria-current');
  });
});

describe('site navigation (4ff4f71)', () => {
  it('Navbar points Pricing at /#pricing so it works off the homepage, and links /docs', () => {
    const markup = renderToStaticMarkup(<Navbar />);
    expect(markup).toContain('href="/#pricing"');
    expect(markup).not.toContain('href="#pricing"');
    expect(markup).toContain('href="/docs"');
  });

  it('Footer points Pricing at /#pricing', () => {
    const markup = renderToStaticMarkup(<Footer />);
    expect(markup).toContain('href="/#pricing"');
    expect(markup).not.toContain('href="#pricing"');
  });
});
