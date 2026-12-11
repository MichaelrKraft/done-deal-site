import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Support from '@/components/docs/sections/Support';

// Hostile FAQ copy: if "<" were not escaped, this would close the JSON-LD script tag early.
vi.mock('@/components/sections/FAQ', () => ({
  faqs: [{ question: 'Q?', answer: '</script><script>alert(1)</script>' }],
}));

describe('docs Support JSON-LD', () => {
  it('escapes "<" so FAQ text cannot break out of the script tag', () => {
    const html = renderToStaticMarkup(<Support />);
    const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
    expect(json).toContain('\\u003c/script>');
    expect(json).not.toContain('<');
    expect(JSON.parse(json).mainEntity[0].acceptedAnswer.text).toBe('</script><script>alert(1)</script>');
  });
});
