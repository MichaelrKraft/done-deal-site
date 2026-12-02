import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildKnowledgeBlock, rankKnowledge, type KnowledgeRow } from '@/lib/remy-knowledge';
import { FakeQuery, fail, ok, queueTables, type QueryOutcome } from '../helpers/supabase';

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: db }));

const SETUP: KnowledgeRow = {
  topic: 'onboarding',
  question: 'How long does setup take?',
  answer: 'Most agents are up and running within 24 hours.',
};
const PRICING: KnowledgeRow = {
  topic: 'pricing',
  question: 'How much does it cost?',
  answer: 'Plans include a 14-day free trial.',
};
const DEADLINES: KnowledgeRow = {
  topic: 'deadlines',
  question: 'Does it track Colorado contract deadlines?',
  answer: 'Yes, deadlines are calculated from the MEC date.',
};
const ROWS = [SETUP, PRICING, DEADLINES];

describe('rankKnowledge', () => {
  it('orders rows by the number of distinct query words they contain', () => {
    expect(rankKnowledge(ROWS, 'colorado deadlines and setup', 4)).toEqual([DEADLINES, SETUP]);
  });

  it('matches case-insensitively across topic, question and answer', () => {
    expect(rankKnowledge(ROWS, 'FREE TRIAL?', 4)).toEqual([PRICING]);
    expect(rankKnowledge(ROWS, 'onboarding', 4)).toEqual([SETUP]);
  });

  it('counts a repeated query word once', () => {
    expect(rankKnowledge(ROWS, 'trial trial trial colorado deadlines', 4)).toEqual([DEADLINES, PRICING]);
  });

  it('respects the limit', () => {
    expect(rankKnowledge(ROWS, 'setup trial colorado', 2)).toHaveLength(2);
  });

  it('returns [] for an empty query', () => {
    expect(rankKnowledge(ROWS, '', 4)).toEqual([]);
  });

  it('returns [] when only stop words and short words are asked', () => {
    expect(rankKnowledge(ROWS, 'What does Done Deal do?', 4)).toEqual([]);
  });

  it('returns [] when nothing matches', () => {
    expect(rankKnowledge(ROWS, 'zebra crossing', 4)).toEqual([]);
  });

  // Regression (Bug Agent cross-review of fea76fd): punctuation-only input yields nothing.
  it('returns [] for punctuation-only input', () => {
    expect(rankKnowledge(ROWS, '!!! & | ()', 4)).toEqual([]);
  });
});

describe('buildKnowledgeBlock', () => {
  it('returns an empty string for no rows, leaving the prompt unchanged', () => {
    expect(buildKnowledgeBlock([])).toBe('');
  });

  it('lists each row as "question → answer" under a reference header', () => {
    expect(buildKnowledgeBlock([SETUP, PRICING])).toBe(
      "\n\nReference facts (use these when relevant; if the question is not covered, say you'll connect them with the team):\n" +
        '- How long does setup take? → Most agents are up and running within 24 hours.\n' +
        '- How much does it cost? → Plans include a 14-day free trial.',
    );
  });
});

describe('searchKnowledge', () => {
  // The module caches table rows for 60s, so each test loads a fresh copy.
  let searchKnowledge: (query: string, limit?: number) => Promise<KnowledgeRow[]>;

  beforeEach(async () => {
    db.from.mockReset();
    db.rpc.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.resetModules();
    ({ searchKnowledge } = await import('@/lib/remy-knowledge'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function loggedText(): string {
    return JSON.stringify([vi.mocked(console.error).mock.calls, vi.mocked(console.warn).mock.calls]);
  }

  it('returns RPC rows directly and skips the table read', async () => {
    const rpc = ok([DEADLINES]);
    db.rpc.mockReturnValue(rpc);

    await expect(searchKnowledge('colorado deadlines')).resolves.toEqual([DEADLINES]);
    expect(db.rpc).toHaveBeenCalledWith('search_remy_knowledge', { q: 'colorado deadlines', n: 4 });
    expect(rpc.argsOf('abortSignal')).toHaveLength(1);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('falls back to keyword ranking over active rows when the RPC finds nothing', async () => {
    db.rpc.mockReturnValue(ok([]));
    const table = ok(ROWS);
    queueTables(db.from, { remy_knowledge: [table] });

    await expect(searchKnowledge('free trial', 2)).resolves.toEqual([PRICING]);
    expect(table.argsOf('select')).toEqual([['topic, question, answer']]);
    expect(table.argsOf('eq')).toEqual([['active', true]]);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('returns [] for a query that matches nothing', async () => {
    db.rpc.mockReturnValue(ok([]));
    queueTables(db.from, { remy_knowledge: [ok(ROWS)] });
    await expect(searchKnowledge('zebra')).resolves.toEqual([]);
  });

  it('falls back to keyword ranking when the RPC errors', async () => {
    db.rpc.mockReturnValue(fail('Could not find the function public.search_remy_knowledge(n, q)', 'PGRST202'));
    queueTables(db.from, { remy_knowledge: [ok(ROWS)] });

    await expect(searchKnowledge('how long does setup take')).resolves.toEqual([SETUP]);
    expect(console.error).toHaveBeenCalledWith(
      '[remy-chat] knowledge search failed:',
      'Could not find the function public.search_remy_knowledge(n, q)',
    );
  });

  // Regression (Bug Agent cross-review of fea76fd): table not migrated → [], logged, no throw, no user text.
  it('returns [] and logs without user text when both the RPC and the table are missing', async () => {
    const query = 'jane.doe@example.com asks about setup pricing';
    db.rpc.mockReturnValue(fail('Could not find the function public.search_remy_knowledge(n, q)', 'PGRST202'));
    queueTables(db.from, { remy_knowledge: [fail("Could not find the table 'public.remy_knowledge'", 'PGRST205')] });

    await expect(searchKnowledge(query)).resolves.toEqual([]);
    expect(console.error).toHaveBeenCalledTimes(2);
    expect(console.error).toHaveBeenLastCalledWith(
      '[remy-chat] knowledge table read failed:',
      "Could not find the table 'public.remy_knowledge'",
    );
    expect(loggedText()).not.toContain('jane.doe');
    expect(loggedText()).not.toContain('pricing');
  });

  it('returns [] and logs only the error message when the client throws', async () => {
    const query = 'my number is 303-555-0100';
    db.rpc.mockImplementation(() => {
      throw new Error('connection reset');
    });

    await expect(searchKnowledge(query)).resolves.toEqual([]);
    expect(console.error).toHaveBeenCalledWith('[remy-chat] knowledge retrieval error:', 'connection reset');
    expect(loggedText()).not.toContain('303-555-0100');
  });

  // Regression (Bug Agent cross-review of fea76fd): a hung RPC is cut off at the 1.5s budget.
  it('gives up after 1.5s when the RPC hangs, without reading the table', async () => {
    vi.useFakeTimers();
    // Node's AbortSignal.timeout does not use the (faked) global timers, so drive it from them.
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')), ms);
      return controller.signal;
    });
    // postgrest-js resolves an aborted request as { error } rather than throwing.
    db.rpc.mockReturnValue(new FakeQuery((signal) => new Promise<QueryOutcome>((resolve) => {
      signal?.addEventListener('abort', () => {
        resolve({ data: null, error: { message: 'AbortError: The operation was aborted.' }, count: null });
      });
    })));

    let settled = false;
    const result = searchKnowledge('setup pricing').then((rows) => {
      settled = true;
      return rows;
    });

    await vi.advanceTimersByTimeAsync(1_499);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual([]);
    expect(timeoutSpy).toHaveBeenCalledWith(1_500);
    expect(db.from).not.toHaveBeenCalled();
    expect(loggedText()).not.toContain('setup pricing');
  });

  it('caches active rows for 60s', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'));
    db.rpc.mockImplementation(() => ok([]));
    queueTables(db.from, { remy_knowledge: [ok(ROWS), ok([PRICING])] });

    await expect(searchKnowledge('setup')).resolves.toEqual([SETUP]);
    vi.advanceTimersByTime(59_999);
    await expect(searchKnowledge('setup')).resolves.toEqual([SETUP]);
    expect(db.from).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await expect(searchKnowledge('setup')).resolves.toEqual([]);
    expect(db.from).toHaveBeenCalledTimes(2);
  });

  it('serves the last good rows when a refresh fails', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'));
    db.rpc.mockImplementation(() => ok([]));
    queueTables(db.from, { remy_knowledge: [ok(ROWS), fail('upstream timeout')] });

    await expect(searchKnowledge('trial')).resolves.toEqual([PRICING]);
    vi.advanceTimersByTime(60_000);
    await expect(searchKnowledge('trial')).resolves.toEqual([PRICING]);
    expect(console.error).toHaveBeenCalledWith('[remy-chat] knowledge table read failed:', 'upstream timeout');
  });
});
