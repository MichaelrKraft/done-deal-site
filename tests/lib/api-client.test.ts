import { describe, expect, it, vi } from 'vitest';
import { NETWORK_ERROR_MESSAGE, fetchRemaining, readApiError } from '@/lib/api-client';

describe('readApiError (03e387a)', () => {
  it("returns the server's error text", async () => {
    const res = new Response('{"error":"Invalid email format"}', { status: 400 });
    expect(await readApiError(res, 'F')).toBe('Invalid email format');
  });

  it('falls back for an HTML error page', async () => {
    expect(await readApiError(new Response('<html>502 Bad Gateway</html>', { status: 502 }), 'F')).toBe('F');
  });

  it.each(['{}', '{"error":""}', '{"error":42}', 'null', '[]', '"oops"', ''])('falls back for body %j', async (body) => {
    expect(await readApiError(new Response(body, { status: 500 }), 'F')).toBe('F');
  });

  it('falls back when the body was already read', async () => {
    const res = new Response('{"error":"x"}', { status: 400 });
    await res.text();
    expect(await readApiError(res, 'F')).toBe('F');
  });

  it('exports the network failure message', () => {
    expect(NETWORK_ERROR_MESSAGE).toBe("We couldn't reach our server. Check your internet connection and try again.");
  });
});

describe('fetchRemaining (aaa731a)', () => {
  function mockFetch(impl: () => Promise<Response>) {
    const fetchMock = vi.fn<typeof fetch>(impl);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('returns the number on success', async () => {
    const fetchMock = mockFetch(async () => new Response('{"remaining":5}'));
    expect(await fetchRemaining('/api/beta/yourcastle/count')).toBe(5);
    expect(fetchMock).toHaveBeenCalledWith('/api/beta/yourcastle/count');
  });

  it('returns 0 when no spots are left (0 is a real value, not a failure)', async () => {
    mockFetch(async () => new Response('{"remaining":0}'));
    expect(await fetchRemaining('/c')).toBe(0);
  });

  it('returns null on a 500 even if the body has a number', async () => {
    mockFetch(async () => new Response('{"remaining":20}', { status: 500 }));
    expect(await fetchRemaining('/c')).toBeNull();
  });

  it('returns null when fetch rejects', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await fetchRemaining('/c')).toBeNull();
  });

  it.each(['{"remaining":"5"}', '{"error":"Could not load the free-deal count"}', 'null', '<html></html>'])(
    'returns null for body %j',
    async (body) => {
      mockFetch(async () => new Response(body));
      expect(await fetchRemaining('/c')).toBeNull();
    },
  );
});
