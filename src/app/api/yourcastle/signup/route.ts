import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { escapeHtml, validateSignup } from '@/lib/validation';
import { sendTelegramNotification } from '@/lib/telegram';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');
const GENERIC_ERROR = 'Something went wrong. Please try again.';

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const validation = validateSignup(body);
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });
    const { firstName, lastName, email, phone } = validation.data;

    // Check for duplicate email
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .limit(1);

    if (existingError) {
      console.error('[yourcastle-signup] Duplicate check failed:', existingError.code);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }
    if (existing.length > 0) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (countError || count === null) {
      console.error('[yourcastle-signup] Count failed:', countError?.code ?? 'null count');
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    const currentCount = count;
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
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
      }
      console.error('[yourcastle-signup] Insert failed:', insertError.code);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    // The row is saved: from here on, notification failures are logged and never change the result.
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    await sendTelegramNotification(
      'yourcastle-signup',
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
    console.error('[yourcastle-signup] Unexpected error:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
