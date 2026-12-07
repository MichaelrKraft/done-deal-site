import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function GET() {
  try {
    const { count, error } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    // remaining: null hides the counter instead of advertising every free deal as still open.
    if (error || count === null) {
      console.error('[yourcastle-count] Count failed:', error?.code ?? 'null count');
      return NextResponse.json(
        { error: 'Could not load count', claimed: null, remaining: null, limit: FREE_DEAL_LIMIT },
        { status: 500 },
      );
    }

    const claimed = count;
    const remaining = Math.max(0, FREE_DEAL_LIMIT - claimed);

    return NextResponse.json({ claimed, remaining, limit: FREE_DEAL_LIMIT });
  } catch (err) {
    console.error('[yourcastle-count] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json(
      { error: 'Could not load count', claimed: null, remaining: null, limit: FREE_DEAL_LIMIT },
      { status: 500 },
    );
  }
}
