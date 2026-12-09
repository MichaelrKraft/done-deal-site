// In-memory stand-in for the supabase-js query builder used by the API routes.
// Each awaited query (maybeSingle(), or awaiting the builder for count/insert) takes
// the next scripted result in order; an unscripted query throws so tests fail loudly.

export type FakeResult = {
  data?: unknown;
  error?: { code: string } | null;
  count?: number | null;
};

export type FakeCall = { table: string; ops: string[]; insert?: unknown };

type Query = {
  select: (...args: unknown[]) => Query;
  eq: (...args: unknown[]) => Query;
  insert: (row: unknown) => Query;
  maybeSingle: () => Promise<FakeResult>;
  then: <T>(onFulfilled: (value: FakeResult) => T, onRejected?: (reason: unknown) => T) => Promise<T>;
};

const queue: FakeResult[] = [];
export const calls: FakeCall[] = [];

function settle(call: FakeCall): Promise<FakeResult> {
  calls.push(call);
  const next = queue.shift();
  if (!next) return Promise.reject(new Error(`Unscripted query on ${call.table}: ${call.ops.join('.')}`));
  return Promise.resolve({ data: null, error: null, count: null, ...next });
}

function query(table: string): Query {
  const call: FakeCall = { table, ops: [] };
  const q: Query = {
    select: () => { call.ops.push('select'); return q; },
    eq: () => { call.ops.push('eq'); return q; },
    insert: (row) => { call.ops.push('insert'); call.insert = row; return q; },
    maybeSingle: () => { call.ops.push('maybeSingle'); return settle(call); },
    then: (onFulfilled, onRejected) => settle(call).then(onFulfilled, onRejected),
  };
  return q;
}

export const fakeSupabase = { from: (table: string) => query(table) };

/** Scripts the results of the next queries, in the order the route awaits them. */
export function scriptQueries(...results: FakeResult[]): void {
  queue.length = 0;
  calls.length = 0;
  queue.push(...results);
}

/** Insert payloads the route attempted. */
export function inserts(): FakeCall[] {
  return calls.filter((c) => c.ops.includes('insert'));
}
