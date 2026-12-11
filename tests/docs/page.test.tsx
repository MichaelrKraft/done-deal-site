import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DocsPage from '@/app/docs/page';
import { TOC_ITEMS } from '@/components/docs/tocItems';

const html = renderToStaticMarkup(<DocsPage />);

describe('/docs page', () => {
  it('has unique TOC ids', () => {
    const ids = TOC_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(TOC_ITEMS.map((i) => i.id))('renders id="%s" exactly once', (id) => {
    expect(html.split(`id="${id}"`).length - 1).toBe(1);
  });

  it('renders sections in TOC order', () => {
    const positions = TOC_ITEMS.map((i) => html.indexOf(`id="${i.id}"`));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('emits FAQPage JSON-LD that parses and holds no raw "<"', () => {
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const json = match![1];
    expect(json).not.toContain('<');
    const data = JSON.parse(json) as { '@type': string; mainEntity: unknown[] };
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity.length).toBeGreaterThan(0);
  });
});
