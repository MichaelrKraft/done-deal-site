import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { logDbError } from '@/lib/db-error';

type Params = { params: Promise<{ slug: string }> };

const COUNT_FAILED = "Couldn't load the spot count. Please refresh the page.";

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;

  const { data: brokerage, error: brokerageError } = await supabaseAdmin
    .from('beta_brokerages')
    .select('free_deal_limit')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  // A DB failure is a 500, not "brokerage not found".
  if (brokerageError) {
    logDbError('beta-count', 'brokerage lookup', brokerageError);
    return NextResponse.json({ error: COUNT_FAILED }, { status: 500 });
  }
  if (!brokerage) {
    return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 });
  }

  const limit = brokerage.free_deal_limit;

  const { count, error } = await supabaseAdmin
    .from('beta_signups')
    .select('*', { count: 'exact', head: true })
    .eq('brokerage_slug', slug);

  // A failed count must not be reported as "all spots still free".
  if (error || count === null) {
    logDbError('beta-count', 'count', error);
    return NextResponse.json({ error: COUNT_FAILED }, { status: 500 });
  }

  const claimed = count;
  const remaining = Math.max(0, limit - claimed);

  return NextResponse.json({ claimed, remaining, limit });
}
