import { describe, expect, it } from 'vitest';
import { escapeHtml } from '@/lib/escape-html';

describe('escapeHtml', () => {
  it('Task 2: escapes & < > " and \'', () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`))
      .toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;');
  });

  it('Task 2: escapes & first, so entities are not double-escaped by order', () => {
    expect(escapeHtml('<')).toBe('&lt;');
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });

  it('Task 2: blocks attribute breakout in a quoted href', () => {
    const value = escapeHtml('a@b.co" onclick="x');
    expect(`<a href="mailto:${value}">`).not.toContain('" onclick=');
  });

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('Jane Doe 555-0100')).toBe('Jane Doe 555-0100');
  });
});
