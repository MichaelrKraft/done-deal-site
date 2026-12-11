import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;

  const { data: brokerage, error: brokerageError } = await supabaseAdmin
    .from('beta_brokerages')
    .select('free_deal_limit')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (brokerageError) {
    console.error('[beta-count] brokerage lookup failed:', brokerageError.code, brokerageError.message);
    return NextResponse.json({ error: 'Count unavailable' }, { status: 500 });
  }

  if (!brokerage) {
    return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 });
  }

  const limit = brokerage.free_deal_limit;

  const { count, error } = await supabaseAdmin
    .from('beta_signups')
    .select('*', { count: 'exact', head: true })
    .eq('brokerage_slug', slug);

  if (error) {
    // Don't report "all spots left" when the count is unknown.
    console.error('[beta-count] count failed:', error.code, error.message);
    return NextResponse.json({ error: 'Count unavailable' }, { status: 500 });
  }

  const claimed = count ?? 0;
  const remaining = Math.max(0, limit - claimed);

  return NextResponse.json({ claimed, remaining, limit });
}
