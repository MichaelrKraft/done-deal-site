import type { Mock } from 'vitest';

export type DbError = { code?: string; message: string };
export type QueryOutcome = { data: unknown; error: DbError | null; count: number | null };

type OutcomeSource = QueryOutcome | ((signal: AbortSignal | undefined) => Promise<QueryOutcome>);

/**
 * Chainable, awaitable stand-in for a postgrest-js query builder. Records every chained
 * call so tests can assert on filters and insert payloads. The outcome may be a function
 * of the abort signal, to mimic postgrest-js resolving `{ error }` when a request is aborted.
 */
export class FakeQuery implements PromiseLike<QueryOutcome> {
  readonly calls: Array<{ method: string; args: unknown[] }> = [];
  private signal: AbortSignal | undefined;

  constructor(private readonly outcome: OutcomeSource) {}

  private chain(method: string, args: unknown[]): this {
    this.calls.push({ method, args });
    return this;
  }

  select(...args: unknown[]): this { return this.chain('select', args); }
  eq(...args: unknown[]): this { return this.chain('eq', args); }
  limit(...args: unknown[]): this { return this.chain('limit', args); }
  insert(...args: unknown[]): this { return this.chain('insert', args); }
  maybeSingle(): this { return this.chain('maybeSingle', []); }

  abortSignal(signal: AbortSignal): this {
    this.signal = signal;
    return this.chain('abortSignal', [signal]);
  }

  /** Arguments of every call to `method`, in order. */
  argsOf(method: string): unknown[][] {
    return this.calls.filter((c) => c.method === method).map((c) => c.args);
  }

  then<TResult1 = QueryOutcome, TResult2 = never>(
    onfulfilled?: ((value: QueryOutcome) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    const pending = typeof this.outcome === 'function'
      ? this.outcome(this.signal)
      : Promise.resolve(this.outcome);
    return pending.then(onfulfilled, onrejected);
  }
}

/** Successful query result. */
export function ok(data: unknown, count: number | null = null): FakeQuery {
  return new FakeQuery({ data, error: null, count });
}

/** Failed query result, shaped like a PostgREST error. */
export function fail(message: string, code?: string): FakeQuery {
  return new FakeQuery({ data: null, error: { code, message }, count: null });
}

/**
 * Wires a mocked `supabaseAdmin.from` to hand out the given queries per table, in order.
 * An unexpected query (wrong table, or more calls than queued) throws, failing the test.
 */
export function queueTables(from: Mock, tables: Record<string, FakeQuery[]>): void {
  from.mockImplementation((table: string) => {
    const next = tables[table]?.shift();
    if (!next) throw new Error(`unexpected query on table "${table}"`);
    return next;
  });
}
