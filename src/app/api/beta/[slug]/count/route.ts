import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

type Params = { params: Promise<{ slug: string }> };

// remaining: null hides the counter instead of showing a made-up number.
const UNAVAILABLE = { error: 'Could not load count', claimed: null, remaining: null, limit: null };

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
      return NextResponse.json({ ...UNAVAILABLE, limit }, { status: 500 });
    }

    const claimed = count;
    const remaining = Math.max(0, limit - claimed);

    return NextResponse.json({ claimed, remaining, limit });
  } catch (err) {
    console.error('[beta-count] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json(UNAVAILABLE, { status: 500 });
  }
}
