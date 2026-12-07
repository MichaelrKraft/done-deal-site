// A scripted stand-in for the Supabase admin client used by the API routes.
// Each query is keyed `${table}:${kind}` where kind is "select", "count" (select with head)
// or "insert". A query with no scripted result throws, so a route that makes an
// unexpected query fails loudly instead of silently getting `undefined`.

export type FakeError = { code: string };
export type FakeResult = { data?: unknown; error?: FakeError | null; count?: number | null };
export type FakeScript = Partial<Record<string, FakeResult | (() => FakeResult)>>;

type QueryKind = 'select' | 'count' | 'insert';

class FakeQuery implements PromiseLike<FakeResult> {
  private kind: QueryKind = 'select';

  constructor(
    private readonly table: string,
    private readonly owner: FakeSupabase,
  ) {}

  select(_columns?: string, options?: { count?: string; head?: boolean }): this {
    if (options?.head) this.kind = 'count';
    return this;
  }

  eq(): this {
    return this;
  }

  limit(): this {
    return this;
  }

  maybeSingle(): this {
    return this;
  }

  insert(row: unknown): this {
    this.kind = 'insert';
    this.owner.inserts.push({ table: this.table, row });
    return this;
  }

  then<R1 = FakeResult, R2 = never>(
    onfulfilled?: ((value: FakeResult) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    return new Promise<FakeResult>((resolve) => {
      resolve(this.owner.resolveQuery(this.table, this.kind));
    }).then(onfulfilled, onrejected);
  }
}

export class FakeSupabase {
  script: FakeScript = {};
  inserts: Array<{ table: string; row: unknown }> = [];
  queries: string[] = [];

  from = (table: string): FakeQuery => new FakeQuery(table, this);

  reset(script: FakeScript = {}): void {
    this.script = script;
    this.inserts = [];
    this.queries = [];
  }

  resolveQuery(table: string, kind: QueryKind): FakeResult {
    const key = `${table}:${kind}`;
    this.queries.push(key);
    const entry = this.script[key];
    if (!entry) throw new Error(`Unscripted Supabase query: ${key}`);
    return typeof entry === 'function' ? entry() : entry;
  }
}

export const fakeSupabaseAdmin = new FakeSupabase();
