import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '@/lib/escape-html';

describe('escapeHtml', () => {
  it('5bf16e5: escapes double and single quotes so text cannot break out of an attribute', () => {
    assert.equal(escapeHtml(`a"onclick="x"@b.co`), 'a&quot;onclick=&quot;x&quot;@b.co');
    assert.equal(escapeHtml(`it's`), 'it&#39;s');
  });

  it('escapes &, < and >', () => {
    assert.equal(escapeHtml('<a href=evil>Claim</a> & more'), '&lt;a href=evil&gt;Claim&lt;/a&gt; &amp; more');
  });

  it('escapes & first, so entities it produces are not escaped twice', () => {
    assert.equal(escapeHtml('<'), '&lt;');
    assert.equal(escapeHtml('&lt;'), '&amp;lt;');
  });

  it('leaves plain text alone', () => {
    assert.equal(escapeHtml('Jane Doe, 555-0100'), 'Jane Doe, 555-0100');
    assert.equal(escapeHtml(''), '');
  });

  it('5bf16e5: no raw angle bracket or quote survives any mix of special characters', () => {
    const out = escapeHtml(`"><img src=x onerror='alert(1)'>`);
    assert.doesNotMatch(out, /[<>"']/);
  });
});
