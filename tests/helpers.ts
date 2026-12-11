import { vi } from 'vitest';

export type DbResult = { data?: unknown; error?: unknown; count?: number | null };
type Op = { method: string; args: unknown[] };

/**
 * Fake Supabase client: each awaited query (from(...)...chain) resolves to the next queued result,
 * or { data: null, error: null, count: null } when the queue is empty. Every chained call is recorded.
 */
export function createDb() {
  const queue: DbResult[] = [];
  const queries: { table: string; ops: Op[] }[] = [];
  const from = vi.fn((table: string) => {
    const query = { table, ops: [] as Op[] };
    queries.push(query);
    const builder: Record<string, unknown> = {
      then: (resolve: (v: DbResult) => unknown, reject: (e: unknown) => unknown) =>
        Promise.resolve(queue.shift() ?? { data: null, error: null, count: null }).then(resolve, reject),
    };
    for (const method of ['select', 'eq', 'insert', 'maybeSingle', 'single']) {
      builder[method] = (...args: unknown[]) => {
        query.ops.push({ method, args });
        return builder;
      };
    }
    return builder;
  });
  return {
    from,
    queue,
    queries,
    reset() {
      queue.length = 0;
      queries.length = 0;
      from.mockClear();
    },
    inserts(): unknown[] {
      return queries.flatMap((q) => q.ops.filter((o) => o.method === 'insert').map((o) => o.args[0]));
    },
  };
}

export type FakeDb = ReturnType<typeof createDb>;

/** A JSON POST request; pass a string to send it unparsed (e.g. malformed JSON). */
export function postJson(url: string, body: unknown, ip = '203.0.113.7'): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

export function okResponse(body: unknown = {}, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

export const validSignup = { firstName: 'Ada', lastName: 'Lovelace', email: 'Ada@Example.com', phone: '555-0100' };
