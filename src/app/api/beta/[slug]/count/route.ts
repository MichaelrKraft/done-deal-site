import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { SLUG_RE } from '@/lib/validate';

type Params = { params: Promise<{ slug: string }> };

const COUNT_ERROR = 'Could not load the free-deal count';

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return NextResponse.json({ error: 'Brokerage not found' }, { status: 404 });

  const { data: brokerage, error: brokerageError } = await supabaseAdmin
    .from('beta_brokerages')
    .select('free_deal_limit')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (brokerageError) {
    console.error('[beta-count] Brokerage lookup failed:', brokerageError.code, brokerageError.message);
    return NextResponse.json({ error: COUNT_ERROR }, { status: 500 });
  }
  if (!brokerage) {
    return NextResponse.json({ error: 'Brokerage not found' }, { status: 404 });
  }

  const limit = brokerage.free_deal_limit;

  const { count, error } = await supabaseAdmin
    .from('beta_signups')
    .select('*', { count: 'exact', head: true })
    .eq('brokerage_slug', slug);

  // A failed count must not read as "0 claimed, all spots left".
  if (error || count === null) {
    console.error('[beta-count] Count failed:', error?.code, error?.message);
    return NextResponse.json({ error: COUNT_ERROR }, { status: 500 });
  }

  const remaining = Math.max(0, limit - count);

  return NextResponse.json({ claimed: count, remaining, limit });
}
