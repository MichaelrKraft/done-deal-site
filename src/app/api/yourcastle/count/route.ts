import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function GET() {
  const { count, error } = await supabaseAdmin
    .from('yourcastle_signups')
    .select('*', { count: 'exact', head: true });

  if (error || count === null) {
    // Never report a fake "all spots open" count when the database is unreachable.
    console.error('[yourcastle-count] count failed:', error?.code ?? '', error?.message ?? 'null count');
    return NextResponse.json({ error: 'Could not load the spot count' }, { status: 500 });
  }

  const claimed = count;
  const remaining = Math.max(0, FREE_DEAL_LIMIT - claimed);

  return NextResponse.json({ claimed, remaining, limit: FREE_DEAL_LIMIT });
}
