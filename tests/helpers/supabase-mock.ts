/**
 * Stand-in for `@/lib/supabase`. Use as `vi.mock('@/lib/supabase', () => import('../helpers/supabase-mock'))`.
 * Every `from(table)...` chain is recorded in `db.queries` and, when awaited, answered by
 * `db.respond`, so tests control each query's `{ data, error, count }` without a network.
 */
export type DbError = { code: string; message: string; details?: string };
export type DbResult = { data?: unknown; error?: DbError | null; count?: number | null };
export type DbOp = { method: string; args: unknown[] };
export type DbQuery = { table: string; ops: DbOp[] };

type Responder = (query: DbQuery) => DbResult;
const emptyResult: Responder = () => ({ data: null, error: null });

export const db: { queries: DbQuery[]; respond: Responder; reset(): void } = {
  queries: [],
  respond: emptyResult,
  reset() {
    db.queries = [];
    db.respond = emptyResult;
  },
};

/** The `args` of the first `method` call in a query chain, e.g. `opArgs(q, 'insert')`. */
export function opArgs(query: DbQuery, method: string): unknown[] | undefined {
  return query.ops.find((op) => op.method === method)?.args;
}

/** True for `select('*', { count: 'exact', head: true })` count queries. */
export function isCountQuery(query: DbQuery): boolean {
  const args = opArgs(query, 'select');
  const options = args?.[1];
  return typeof options === 'object' && options !== null && 'count' in options;
}

/** Queries on `table` that called `insert`. */
export function inserts(table: string): DbQuery[] {
  return db.queries.filter((q) => q.table === table && opArgs(q, 'insert'));
}

function chain(query: DbQuery): unknown {
  const builder: unknown = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') {
          return (onFulfilled?: (value: DbResult) => unknown, onRejected?: (reason: unknown) => unknown) =>
            Promise.resolve()
              .then(() => db.respond(query))
              .then(onFulfilled, onRejected);
        }
        return (...args: unknown[]) => {
          query.ops.push({ method: String(prop), args });
          return builder;
        };
      },
    },
  );
  return builder;
}

function from(table: string): unknown {
  const query: DbQuery = { table, ops: [] };
  db.queries.push(query);
  return chain(query);
}

export const supabaseAdmin = { from };
export const supabase = { from };
