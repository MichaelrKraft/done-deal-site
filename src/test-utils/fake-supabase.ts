// In-memory stand-in for the Supabase client used by the API routes. Results are scripted per
// `table.kind`, where kind is how the route used the query builder:
//   select  - list query awaited directly        single - .maybeSingle() or .single()
//   count   - .select('*', { head: true })        insert - .insert(row)
// An unscripted query rejects, so a route reaching an unexpected query fails the test loudly.

export type DbError = { code?: string; message?: string; details?: string };
export type DbResult = { data?: unknown; error?: DbError | null; count?: number | null };
type Kind = 'select' | 'single' | 'count' | 'insert';
export type DbCall = { table: string; kind: Kind; row?: unknown };

export function createFakeSupabase() {
  const results = new Map<string, DbResult>();
  const calls: DbCall[] = [];

  function from(table: string) {
    let kind: Kind = 'select';
    let row: unknown;
    const builder = {
      select(_columns?: string, options?: { count?: string; head?: boolean }) {
        if (options?.head) kind = 'count';
        return builder;
      },
      eq() {
        return builder;
      },
      limit() {
        return builder;
      },
      insert(value: unknown) {
        kind = 'insert';
        row = value;
        return builder;
      },
      maybeSingle() {
        kind = 'single';
        return builder;
      },
      // Pre-fix routes (used only to prove regression tests fail on old code) called .single().
      single() {
        kind = 'single';
        return builder;
      },
      then<T>(
        onFulfilled?: (value: DbResult) => T | PromiseLike<T>,
        onRejected?: (reason: unknown) => T | PromiseLike<T>,
      ): Promise<T> {
        calls.push({ table, kind, row });
        const key = `${table}.${kind}`;
        const result = results.get(key);
        const settled = result
          ? Promise.resolve(result)
          : Promise.reject(new Error(`Unscripted fake DB query: ${key}`));
        return settled.then(onFulfilled, onRejected);
      },
    };
    return builder;
  }

  return {
    client: { from },
    calls,
    script(key: string, result: DbResult) {
      results.set(key, result);
    },
    reset() {
      results.clear();
      calls.length = 0;
    },
    inserts(table: string): unknown[] {
      return calls.filter((c) => c.table === table && c.kind === 'insert').map((c) => c.row);
    },
  };
}

export const fakeDb = createFakeSupabase();
