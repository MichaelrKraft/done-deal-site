import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml, sendTelegramNotification, validateSignup } from '@/lib/signup';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const input = validateSignup(body);
    if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });
    const { firstName, lastName, email, phone } = input.data;

    // Counted only after validation so typos and bad JSON don't spend the budget. Generous per-IP cap:
    // event attendees share one venue Wi-Fi IP.
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 150, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    // Check for duplicate email
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });
    if (countError) throw countError;

    const currentCount = count ?? 0;
    const gotFreeDeal = currentCount < FREE_DEAL_LIMIT;
    const spotNumber = currentCount + 1;

    // Insert signup
    const { error: insertError } = await supabaseAdmin
      .from('yourcastle_signups')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        brokerage: 'Your Castle Real Estate',
        free_deal: gotFreeDeal,
        spot_number: spotNumber,
        source: 'yourcastle-event-2026',
      });

    if (insertError) {
      // Unique violation: a concurrent request for the same email won the race.
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
      }
      throw insertError;
    }

    // Send Telegram notification
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    await sendTelegramNotification(
      `🎯 <b>New Your Castle Signup!</b>\n\n` +
      `${dealStatus}\n\n` +
      `👤 ${escapeHtml(firstName)} ${escapeHtml(lastName)}\n` +
      `📧 ${escapeHtml(email)}\n` +
      `📱 ${escapeHtml(phone)}\n\n` +
      `${gotFreeDeal ? `${FREE_DEAL_LIMIT - spotNumber} free deals remaining` : 'All free deals claimed'}`
    );

    return NextResponse.json({
      success: true,
      gotFreeDeal,
      spotNumber,
      remaining: Math.max(0, FREE_DEAL_LIMIT - spotNumber),
    });
  } catch (error) {
    // Code and message only: Postgres error details can echo the submitted email.
    const e = error as { code?: string; message?: string };
    console.error('[yourcastle-signup] error:', e?.code ?? '', e?.message ?? 'unknown');
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
