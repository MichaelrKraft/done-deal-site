import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resetNet, stubFetch } from '../helpers/net';
import { fetchRemaining } from '@/lib/fetch-remaining';

afterEach(resetNet);

describe('fetchRemaining', () => {
  it('returns the remaining number from a good response', async () => {
    stubFetch(() => Response.json({ claimed: 3, remaining: 17, limit: 20 }));
    assert.equal(await fetchRemaining('/api/count'), 17);
  });

  it('e82967a: 0 spots left is a real answer, not "unknown"', async () => {
    stubFetch(() => Response.json({ remaining: 0 }));
    assert.equal(await fetchRemaining('/api/count'), 0);
  });

  it('e82967a: a 500 or 404 returns null so callers keep the last known value (not undefined)', async () => {
    stubFetch(() => Response.json({ error: 'Could not load the spot count' }, { status: 500 }));
    assert.equal(await fetchRemaining('/api/count'), null);
    stubFetch(() => Response.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 }));
    assert.equal(await fetchRemaining('/api/count'), null);
  });

  it('e82967a: a network failure returns null instead of throwing (the 15s poll must not reject)', async () => {
    stubFetch(() => {
      throw new TypeError('fetch failed');
    });
    assert.equal(await fetchRemaining('/api/count'), null);
  });

  it('e82967a: an HTML 502 page or malformed JSON returns null', async () => {
    stubFetch(() => new Response('<html>502 Bad Gateway</html>', { status: 200 }));
    assert.equal(await fetchRemaining('/api/count'), null);
  });

  it('returns null when "remaining" is missing or not a number', async () => {
    for (const body of [{}, { remaining: '3' }, { remaining: null }, null, [], 'text']) {
      stubFetch(() => Response.json(body));
      assert.equal(await fetchRemaining('/api/count'), null, JSON.stringify(body));
    }
  });
});
