import { describe, expect, it } from 'vitest';
import { readJsonObject } from '@/lib/request-body';

const URL_ = 'https://done-deal.test/api/x';

function post(body: string, headers: Record<string, string> = {}): Request {
  return new Request(URL_, { method: 'POST', body, headers });
}

describe('readJsonObject (03e387a)', () => {
  it('returns 400 for malformed JSON', async () => {
    expect(await readJsonObject(post('{x'), 100)).toMatchObject({ ok: false, status: 400 });
  });

  it.each(['null', '[]', '"a string"', '5', 'true'])('returns 400 for non-object JSON %s', async (body) => {
    expect(await readJsonObject(post(body), 100)).toEqual({
      ok: false,
      status: 400,
      error: 'Request body must be a JSON object',
    });
  });

  it('returns 413 for a 101-byte body with max 100', async () => {
    const body = JSON.stringify({ a: 'x'.repeat(93) });
    expect(body).toHaveLength(101);
    expect(await readJsonObject(post(body), 100)).toEqual({
      ok: false,
      status: 413,
      error: 'Request body is too large (max 100 bytes)',
    });
  });

  it('accepts a body of exactly max bytes', async () => {
    const body = JSON.stringify({ a: 'x'.repeat(92) });
    expect(body).toHaveLength(100);
    expect(await readJsonObject(post(body), 100)).toEqual({ ok: true, body: { a: 'x'.repeat(92) } });
  });

  it('parses a valid object', async () => {
    expect(await readJsonObject(post('{"a":1}'), 100)).toEqual({ ok: true, body: { a: 1 } });
  });

  it('returns 413 from Content-Length alone, before reading the body', async () => {
    const request = post('{"a":1}', { 'content-length': '101' });
    expect(await readJsonObject(request, 100)).toMatchObject({ ok: false, status: 413 });
    expect(request.bodyUsed).toBe(false);
  });

  it('still returns 413 when Content-Length understates the real size', async () => {
    const body = JSON.stringify({ a: 'x'.repeat(500) });
    expect(await readJsonObject(post(body, { 'content-length': '10' }), 100)).toMatchObject({ ok: false, status: 413 });
  });

  it('ignores a non-numeric Content-Length and measures the stream', async () => {
    expect(await readJsonObject(post('{"a":1}', { 'content-length': 'abc' }), 100)).toEqual({ ok: true, body: { a: 1 } });
  });

  it('counts bytes, not characters, for non-ASCII text', async () => {
    const body = JSON.stringify({ a: 'é'.repeat(46) }); // 8 + 46 * 2 = 100 bytes, 54 chars
    expect(Buffer.byteLength(body)).toBe(100);
    expect(await readJsonObject(post(body), 100)).toEqual({ ok: true, body: { a: 'é'.repeat(46) } });
    expect(await readJsonObject(post(body), 99)).toMatchObject({ ok: false, status: 413 });
  });

  it('decodes multi-byte characters split across stream chunks', async () => {
    const bytes = new TextEncoder().encode('{"a":"🏠"}');
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        // Split inside the 4-byte emoji.
        controller.enqueue(bytes.slice(0, 8));
        controller.enqueue(bytes.slice(8));
        controller.close();
      },
    });
    const request = new Request(URL_, { method: 'POST', body: stream, duplex: 'half' } as RequestInit);
    expect(await readJsonObject(request, 100)).toEqual({ ok: true, body: { a: '🏠' } });
  });

  it('returns 400 when there is no body at all', async () => {
    expect(await readJsonObject(new Request(URL_, { method: 'POST' }), 100)).toEqual({
      ok: false,
      status: 400,
      error: 'Request body is required',
    });
  });

  it('returns 400 for an empty body', async () => {
    expect(await readJsonObject(post(''), 100)).toMatchObject({ ok: false, status: 400 });
  });
});
