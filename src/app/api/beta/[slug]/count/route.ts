import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

type Params = { params: Promise<{ slug: string }> };

// On a failed query return remaining: null (the UI hides the counter) rather than a
// made-up number: "20 of 20 remaining" during an outage would be false scarcity copy.
const UNAVAILABLE = { error: 'Count unavailable', claimed: null, remaining: null, limit: null };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { slug } = await params;

    const { data: brokerage, error: brokerageError } = await supabaseAdmin
      .from('beta_brokerages')
      .select('free_deal_limit')
      .eq('slug', slug)
      .eq('active', true)
      .maybeSingle();

    if (brokerageError) {
      console.error('[beta-count] Brokerage lookup failed:', brokerageError.code);
      return NextResponse.json(UNAVAILABLE, { status: 500 });
    }
    if (!brokerage) {
      return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 });
    }

    const limit = brokerage.free_deal_limit;

    const { count, error } = await supabaseAdmin
      .from('beta_signups')
      .select('*', { count: 'exact', head: true })
      .eq('brokerage_slug', slug);

    if (error || count === null) {
      console.error('[beta-count] Count failed:', error?.code ?? 'null count');
      return NextResponse.json(UNAVAILABLE, { status: 500 });
    }

    return NextResponse.json({ claimed: count, remaining: Math.max(0, limit - count), limit });
  } catch (err) {
    console.error('[beta-count] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json(UNAVAILABLE, { status: 500 });
  }
}
