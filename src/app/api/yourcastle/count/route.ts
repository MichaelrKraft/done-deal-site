import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { logDbError } from '@/lib/db-error';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function GET() {
  const { count, error } = await supabaseAdmin
    .from('yourcastle_signups')
    .select('*', { count: 'exact', head: true });

  // A failed count must not be reported as "all spots still free".
  if (error || count === null) {
    logDbError('yourcastle-count', 'count', error);
    return NextResponse.json(
      { error: "Couldn't load the spot count. Please refresh the page." },
      { status: 500 },
    );
  }

  const claimed = count;
  const remaining = Math.max(0, FREE_DEAL_LIMIT - claimed);

  return NextResponse.json({ claimed, remaining, limit: FREE_DEAL_LIMIT });
}
