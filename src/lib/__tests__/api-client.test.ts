import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NETWORK_ERROR,
  apiErrorMessage,
  fetchRemaining,
  parseRemaining,
  postJson,
} from '@/lib/api-client';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('apiErrorMessage', () => {
  it('prefers the server error string', () => {
    expect(apiErrorMessage(400, { error: 'Please enter a valid email address' })).toBe(
      'Please enter a valid email address',
    );
    expect(apiErrorMessage(500, { error: 'We could not save it' })).toBe('We could not save it');
  });

  it.each([{ error: '' }, { error: '   ' }, { error: 42 }, { error: null }, {}, null, 'text', undefined])(
    'falls back to a status message for body %j',
    (body) => {
      expect(apiErrorMessage(400, body)).toMatch(/rejected \(error 400\)/);
    },
  );

  it('has specific fallbacks for 429 and 5xx', () => {
    expect(apiErrorMessage(429, null)).toMatch(/Too many attempts/);
    expect(apiErrorMessage(500, null)).toMatch(/error 500.*try again/);
    expect(apiErrorMessage(503, {})).toMatch(/error 503/);
  });
});

describe('parseRemaining', () => {
  it('accepts finite non-negative numbers, including 0', () => {
    expect(parseRemaining({ remaining: 7 })).toBe(7);
    expect(parseRemaining({ remaining: 0 })).toBe(0);
  });

  it.each([
    [{ remaining: -1 }],
    [{ remaining: NaN }],
    [{ remaining: Infinity }],
    [{ remaining: '5' }],
    [{ remaining: null }],
    [{}],
    [null],
    [undefined],
    ['5'],
    [5],
  ])('returns null (unknown) for %j', (body) => {
    expect(parseRemaining(body)).toBeNull();
  });
});

describe('postJson', () => {
  it('POSTs the payload as JSON and returns the parsed body', async () => {
    fetchMock.mockResolvedValue(Response.json({ success: true, spotNumber: 3 }));
    const result = await postJson<{ spotNumber: number }>('/api/x', { a: 1 });
    expect(result).toEqual({ ok: true, data: { success: true, spotNumber: 3 } });
    expect(fetchMock).toHaveBeenCalledWith('/api/x', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":1}',
    });
  });

  it('turns a network failure into a message instead of throwing', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await postJson('/api/x', {})).toEqual({ ok: false, error: NETWORK_ERROR });
  });

  it('surfaces the server error message on a non-2xx JSON reply', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'This email has already claimed a spot.' }, { status: 409 }));
    expect(await postJson('/api/x', {})).toEqual({ ok: false, error: 'This email has already claimed a spot.' });
  });

  it('uses a status message on a non-JSON error page (proxy 502)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    const result = await postJson('/api/x', {});
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.error).toMatch(/error 502/);
  });

  it('does not report success for a 200 whose body is not JSON, or is JSON null', async () => {
    fetchMock.mockResolvedValueOnce(new Response('OK', { status: 200 }));
    expect(await postJson('/api/x', {})).toMatchObject({ ok: false });
    fetchMock.mockResolvedValueOnce(new Response('null', { status: 200 }));
    expect(await postJson('/api/x', {})).toMatchObject({ ok: false });
  });
});

describe('fetchRemaining', () => {
  it('returns the remaining count', async () => {
    fetchMock.mockResolvedValue(Response.json({ claimed: 5, remaining: 15, limit: 20 }));
    expect(await fetchRemaining('/api/yourcastle/count')).toBe(15);
  });

  it('returns null and logs the status on a non-OK reply', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'x' }, { status: 500 }));
    expect(await fetchRemaining('/api/c')).toBeNull();
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 500'));
  });

  it('returns null and logs on a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await fetchRemaining('/api/c')).toBeNull();
    expect(console.warn).toHaveBeenCalled();
  });

  it('returns null when the body is not JSON or has no valid remaining', async () => {
    fetchMock.mockResolvedValueOnce(new Response('nope', { status: 200 }));
    expect(await fetchRemaining('/api/c')).toBeNull();
    fetchMock.mockResolvedValueOnce(Response.json({ remaining: -3 }));
    expect(await fetchRemaining('/api/c')).toBeNull();
  });
});
