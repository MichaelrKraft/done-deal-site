import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function GET() {
  const { count, error } = await supabaseAdmin
    .from('yourcastle_signups')
    .select('*', { count: 'exact', head: true });

  // A failed count must not read as "0 claimed, all spots left".
  if (error || count === null) {
    console.error('[yourcastle-count] Count failed:', error?.code, error?.message);
    return NextResponse.json({ error: 'Could not load the free-deal count' }, { status: 500 });
  }

  const remaining = Math.max(0, FREE_DEAL_LIMIT - count);

  return NextResponse.json({ claimed: count, remaining, limit: FREE_DEAL_LIMIT });
}
