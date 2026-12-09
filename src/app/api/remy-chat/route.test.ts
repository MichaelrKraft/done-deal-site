import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';
import { postJson, postRaw } from '@/test/requests';

const URL_ = 'http://localhost/api/remy-chat';
const req = (r: Request) => new NextRequest(r);

beforeEach(() => {
  vi.stubEnv('GOOGLE_AI_API_KEY', 'test-gemini-key');
});

// isOriginAllowed moved to src/lib/origin.ts in a73a314; remy-chat behaviour must not change.
describe('POST /api/remy-chat origin guard (bug a73a314)', () => {
  it('disallowed origin -> 403 and Gemini is never called', async () => {
    const res = await POST(req(postJson(URL_, { userText: 'hi' }, { origin: 'https://done-deal.co.evil.com' })));
    expect(res.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('allowed origin passes the guard (reaches body validation)', async () => {
    const res = await POST(req(postRaw(URL_, '{bad', { origin: 'https://www.done-deal.co' })));
    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('missing Origin passes the guard; invalid userText -> 400', async () => {
    const res = await POST(req(postJson(URL_, { userText: 5 })));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'userText must be a string' });
  });

  it('missing GOOGLE_AI_API_KEY -> 503', async () => {
    vi.stubEnv('GOOGLE_AI_API_KEY', undefined);
    expect((await POST(req(postJson(URL_, { userText: 'hi' })))).status).toBe(503);
  });
});
