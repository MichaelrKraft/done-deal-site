import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

type Params = { params: Promise<{ slug: string }> };

function countFailed(step: string, err: { code?: string; message: string } | null) {
  // Never report a fake "all spots open" count when the database is unreachable.
  console.error(`[beta-count] ${step} failed:`, err?.code ?? '', err?.message ?? 'null count');
  return NextResponse.json({ error: 'Could not load the spot count' }, { status: 500 });
}

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;

  const { data: brokerage, error: brokerageError } = await supabaseAdmin
    .from('beta_brokerages')
    .select('free_deal_limit')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (brokerageError) return countFailed('brokerage lookup', brokerageError);
  if (!brokerage) {
    return NextResponse.json({ claimed: 0, remaining: 0, limit: 0 }, { status: 404 });
  }

  const limit = brokerage.free_deal_limit;

  const { count, error } = await supabaseAdmin
    .from('beta_signups')
    .select('*', { count: 'exact', head: true })
    .eq('brokerage_slug', slug);

  if (error || count === null) return countFailed('count', error);

  const claimed = count;
  const remaining = Math.max(0, limit - claimed);

  return NextResponse.json({ claimed, remaining, limit });
}
