import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

// On a failed query return remaining: null (the UI hides the counter) rather than
// claiming every free deal is still open.
const UNAVAILABLE = { error: 'Count unavailable', claimed: null, remaining: null, limit: null };

export async function GET() {
  try {
    const { count, error } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (error || count === null) {
      console.error('[yourcastle-count] Count failed:', error?.code ?? 'null count');
      return NextResponse.json(UNAVAILABLE, { status: 500 });
    }

    const remaining = Math.max(0, FREE_DEAL_LIMIT - count);
    return NextResponse.json({ claimed: count, remaining, limit: FREE_DEAL_LIMIT });
  } catch (err) {
    console.error('[yourcastle-count] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json(UNAVAILABLE, { status: 500 });
  }
}
