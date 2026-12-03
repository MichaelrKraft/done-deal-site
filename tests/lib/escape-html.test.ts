import { describe, expect, it } from 'vitest';
import { escapeHtml } from '@/lib/escape-html';

describe('escapeHtml', () => {
  it('escapes quotes as well as & < > (03e387a)', () => {
    expect(escapeHtml('a"b\'<c>&')).toBe('a&quot;b&#39;&lt;c&gt;&amp;');
  });

  it('cannot close a double-quoted attribute (03e387a)', () => {
    const attr = `href="mailto:${escapeHtml('x"onclick="alert(1)"@e.co')}"`;
    expect(attr).toBe('href="mailto:x&quot;onclick=&quot;alert(1)&quot;@e.co"');
    expect(attr.match(/"/g)).toHaveLength(2);
  });

  it('escapes & first, so it never double-escapes its own entities', () => {
    expect(escapeHtml('<')).toBe('&lt;');
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });

  it('turns a tag into inert text', () => {
    expect(escapeHtml('<a href="https://evil">x</a>')).toBe('&lt;a href=&quot;https://evil&quot;&gt;x&lt;/a&gt;');
  });

  it('leaves plain text, unicode and the empty string unchanged', () => {
    expect(escapeHtml('')).toBe('');
    expect(escapeHtml('Jane Doe 123')).toBe('Jane Doe 123');
    expect(escapeHtml('Zoë — café 🏠')).toBe('Zoë — café 🏠');
  });

  it('escapes every occurrence, not just the first', () => {
    expect(escapeHtml('<<>>""\'\'&&')).toBe('&lt;&lt;&gt;&gt;&quot;&quot;&#39;&#39;&amp;&amp;');
  });
});
