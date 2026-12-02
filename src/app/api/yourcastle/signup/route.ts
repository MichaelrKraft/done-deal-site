import { NextResponse, after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml, sendTelegramNotification } from '@/lib/notify';
import { parseSignup } from '@/lib/signup';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

export async function POST(request: Request) {
  try {
    // Generous limit: agents at a live brokerage event often share one venue IP.
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 50, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const parsed = parseSignup(await request.json().catch(() => null));
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { firstName, lastName, email, phone } = parsed.data;

    // Check for duplicate email
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .limit(1);

    if (existingError) {
      console.error('[yourcastle-signup] duplicate check failed:', existingError.code, existingError.message);
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }
    if (existing.length > 0) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (countError || count === null) {
      console.error('[yourcastle-signup] count failed:', countError?.code, countError?.message);
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }

    const gotFreeDeal = count < FREE_DEAL_LIMIT;
    const spotNumber = count + 1;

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
      // 23505 = unique violation: a concurrent request with the same email won the race.
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
      }
      console.error('[yourcastle-signup] insert failed:', insertError.code, insertError.message);
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }

    // after() runs once the response is sent, so a Telegram failure can no longer
    // turn a saved signup into a 500 (which made the user's retry hit "already claimed").
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    after(() => sendTelegramNotification(
      'yourcastle-signup',
      `🎯 <b>New Your Castle Signup!</b>\n\n` +
      `${dealStatus}\n\n` +
      `👤 ${escapeHtml(firstName)} ${escapeHtml(lastName)}\n` +
      `📧 ${escapeHtml(email)}\n` +
      `📱 ${escapeHtml(phone)}\n\n` +
      `${gotFreeDeal ? `${FREE_DEAL_LIMIT - spotNumber} free deals remaining` : 'All free deals claimed'}`
    ));

    return NextResponse.json({
      success: true,
      gotFreeDeal,
      spotNumber,
      remaining: Math.max(0, FREE_DEAL_LIMIT - spotNumber),
    });
  } catch (error) {
    console.error('[yourcastle-signup] unexpected error:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
