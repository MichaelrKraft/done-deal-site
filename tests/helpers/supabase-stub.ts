// Stands in for src/lib/supabase.ts under `npm test` (see tests/register.mjs).
// A tiny chainable query builder: every call is recorded, and `fakeDb.respond` decides the result.

export type DbError = { code?: string; message: string };
export type DbCall = {
  table: string;
  op: 'select' | 'insert';
  payload?: unknown;
  filters: Array<[string, unknown]>;
  head: boolean;
  single: boolean;
};
export type DbResult = { data?: unknown; error?: DbError | null; count?: number | null };
type DbResponse = { data: unknown; error: DbError | null; count: number | null };

export const fakeDb: {
  calls: DbCall[];
  respond: (call: DbCall) => DbResult;
  reset: () => void;
} = {
  calls: [],
  respond: () => ({}),
  reset() {
    fakeDb.calls.length = 0;
    fakeDb.respond = () => ({});
  },
};

function builder(table: string) {
  const call: DbCall = { table, op: 'select', filters: [], head: false, single: false };
  const run = (): Promise<DbResponse> => {
    fakeDb.calls.push(call);
    const r = fakeDb.respond(call);
    return Promise.resolve({ data: r.data ?? null, error: r.error ?? null, count: r.count ?? null });
  };
  const b = {
    select(_columns?: string, options?: { head?: boolean }) {
      call.head = options?.head === true;
      return b;
    },
    insert(payload: unknown) {
      call.op = 'insert';
      call.payload = payload;
      return b;
    },
    eq(column: string, value: unknown) {
      call.filters.push([column, value]);
      return b;
    },
    limit() {
      return b;
    },
    maybeSingle() {
      call.single = true;
      return run();
    },
    then: (...args: Parameters<Promise<DbResponse>['then']>) => run().then(...args),
  };
  return b;
}

export const supabaseAdmin = { from: builder };
export const supabase = supabaseAdmin;
