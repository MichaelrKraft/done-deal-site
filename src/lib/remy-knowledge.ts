import { supabaseAdmin } from '@/lib/supabase';

export interface KnowledgeRow {
  topic: string;
  question: string;
  answer: string;
}

const CACHE_MS = 60_000;
// Total budget for knowledge retrieval per chat request; on timeout the chat proceeds without it.
const RETRIEVAL_TIMEOUT_MS = 1_500;

// Words too common in visitor questions (or in every row) to signal relevance.
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'you', 'your', 'are', 'what', 'how', 'does', 'can', 'with', 'this', 'that',
  'about', 'tell', 'done', 'deal', 'have', 'there', 'any', 'who', 'why', 'when', 'will',
]);

let cache: { at: number; rows: KnowledgeRow[] } | null = null;

/**
 * Pure fallback ranking: scores rows by how many distinct query words appear in
 * their topic, question or answer, best first. Rows with no hits are dropped.
 */
export function rankKnowledge(rows: KnowledgeRow[], query: string, limit: number): KnowledgeRow[] {
  const tokens = [...new Set(query.toLowerCase().split(/\W+/))].filter((t) => t.length > 2 && !STOP_WORDS.has(t));
  if (tokens.length === 0) return [];
  return rows
    .map((row) => {
      const hay = `${row.topic} ${row.question} ${row.answer}`.toLowerCase();
      return { row, hits: tokens.filter((t) => hay.includes(t)).length };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((x) => x.row);
}

/** Builds the system-prompt addendum from retrieved rows; empty string when there are none. */
export function buildKnowledgeBlock(rows: KnowledgeRow[]): string {
  if (rows.length === 0) return '';
  const facts = rows.map((k) => `- ${k.question} → ${k.answer}`).join('\n');
  return `\n\nReference facts (use these when relevant; if the question is not covered, say you'll connect them with the team):\n${facts}`;
}

/** Loads all active rows (cached 60s). On error returns the last good cache, or []. */
async function getAllActive(signal: AbortSignal): Promise<KnowledgeRow[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  const { data, error } = await supabaseAdmin
    .from('remy_knowledge')
    .select('topic, question, answer')
    .eq('active', true)
    .abortSignal(signal);
  if (error) {
    console.error('[remy-chat] knowledge table read failed:', error.message);
    return cache?.rows ?? [];
  }
  cache = { at: Date.now(), rows: (data ?? []) as KnowledgeRow[] };
  return cache.rows;
}

/**
 * Returns up to `limit` knowledge rows relevant to the visitor's question.
 * Tries the Postgres FTS RPC first, then in-memory keyword ranking over cached rows.
 * Never throws and never waits longer than ~1.5s: any failure yields [] so chat is unaffected.
 */
export async function searchKnowledge(query: string, limit = 4): Promise<KnowledgeRow[]> {
  const signal = AbortSignal.timeout(RETRIEVAL_TIMEOUT_MS);
  try {
    const { data, error } = await supabaseAdmin
      .rpc('search_remy_knowledge', { q: query, n: limit })
      .abortSignal(signal);
    if (error) console.error('[remy-chat] knowledge search failed:', error.message);
    else if (Array.isArray(data) && data.length > 0) return data as KnowledgeRow[];
    if (signal.aborted) return [];
    return rankKnowledge(await getAllActive(signal), query, limit);
  } catch (err) {
    console.error('[remy-chat] knowledge retrieval error:', err instanceof Error ? err.message : 'unknown');
    return [];
  }
}
