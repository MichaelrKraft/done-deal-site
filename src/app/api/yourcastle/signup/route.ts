import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml } from '@/lib/escape-html';
import { sendTelegramNotification } from '@/lib/telegram';
import { validateSignup } from '@/lib/signup-validation';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');

function serverError(step: string, err: { code?: string; message: string }) {
  console.error(`[yourcastle-signup] ${step} failed:`, err.code ?? '', err.message);
  return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
}

export async function POST(request: Request) {
  try {
    // Generous per-IP limit: event signups often share one venue Wi-Fi address.
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 30, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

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
      .limit(1)
      .maybeSingle();

    if (existingError) return serverError('duplicate check', existingError);
    if (existing) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (countError || count === null) {
      return serverError('count', countError ?? { message: 'null count' });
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

    if (insertError?.code === '23505') {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }
    if (insertError) return serverError('insert', insertError);

    // Send Telegram notification (never throws, so a saved signup always returns success)
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    await sendTelegramNotification(
      `🎯 <b>New Your Castle Signup!</b>\n\n` +
      `${dealStatus}\n\n` +
      `👤 ${escapeHtml(firstName)} ${escapeHtml(lastName)}\n` +
      `📧 ${escapeHtml(email)}\n` +
      `📱 ${escapeHtml(phone)}\n\n` +
      `${gotFreeDeal ? `${FREE_DEAL_LIMIT - spotNumber} free deals remaining` : 'All free deals claimed'}`,
      'yourcastle-signup',
    );

    return NextResponse.json({
      success: true,
      gotFreeDeal,
      spotNumber,
      remaining: Math.max(0, FREE_DEAL_LIMIT - spotNumber),
    });
  } catch (error) {
    console.error('[yourcastle-signup] Unexpected error:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
