import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { slug } = await params;

    const { data: brokerage, error: brokerageError } = await supabaseAdmin
      .from('beta_brokerages')
      .select('free_deal_limit')
      .eq('slug', slug)
      .eq('active', true)
      .maybeSingle();

    // A failed lookup is a server error, not "brokerage not found".
    if (brokerageError) throw brokerageError;
    if (!brokerage) {
      return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 });
    }

    const limit = brokerage.free_deal_limit;

    const { count, error } = await supabaseAdmin
      .from('beta_signups')
      .select('*', { count: 'exact', head: true })
      .eq('brokerage_slug', slug);

    if (error) {
      return NextResponse.json({ claimed: 0, remaining: limit, limit });
    }

    const claimed = count ?? 0;
    const remaining = Math.max(0, limit - claimed);

    return NextResponse.json({ claimed, remaining, limit });
  } catch (error) {
    const e = error as { code?: string; message?: string } | null;
    console.error('[beta-count] failed:', e?.code ?? '', e?.message ?? 'unknown');
    return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 500 });
  }
}
