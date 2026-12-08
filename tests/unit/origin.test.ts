import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isOriginAllowed } from '@/lib/origin';

describe('isOriginAllowed', () => {
  it('allows a missing Origin (curl, server-to-server; per-IP limits cover it)', () => {
    assert.equal(isOriginAllowed(null), true);
  });

  it('allows the production and local dev origins', () => {
    for (const o of ['https://done-deal.co', 'https://www.done-deal.co', 'http://localhost:3000', 'http://localhost:3001']) {
      assert.equal(isOriginAllowed(o), true, o);
    }
  });

  it('allows Render and Vercel preview hosts', () => {
    assert.equal(isOriginAllowed('https://done-deal-pr-12.onrender.com'), true);
    assert.equal(isOriginAllowed('https://done-deal-git-main-team.vercel.app'), true);
  });

  it('73ac857: rejects other websites, look-alike hosts, other schemes/ports and unparseable origins', () => {
    for (const o of [
      'https://evil.example',
      'https://done-deal.co.evil.example',
      'https://notdone-deal.co',
      'http://done-deal.co',
      'http://localhost:9999',
      'https://notvercel.app',
      'null',
      'not a url',
    ]) {
      assert.equal(isOriginAllowed(o), false, o);
    }
  });

  it(
    'a stranger hosting on *.vercel.app or *.onrender.com is rejected',
    { todo: 'Known gap (reported by the Bug Agent): any *.vercel.app / *.onrender.com host is trusted. Needs the real preview hostnames from Mike.' },
    () => {
      assert.equal(isOriginAllowed('https://someone-elses-app.vercel.app'), false);
    },
  );
});
