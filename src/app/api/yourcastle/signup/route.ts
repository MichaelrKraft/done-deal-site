import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml } from '@/lib/escape-html';
import { readJsonObject } from '@/lib/request-body';
import { sendTelegramNotification } from '@/lib/telegram';
import { validateSignup } from '@/lib/validate';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');
const MAX_BODY_BYTES = 4096;
// Same new per-IP limit as /api/beta/[slug]/signup (this route had none).
const SIGNUPS_PER_IP_PER_HOUR = 30;
const RETRY_MESSAGE = "We couldn't complete your signup just now. Please try again in a moment.";

export async function POST(request: Request) {
  try {
    const parsed = await readJsonObject(request, MAX_BODY_BYTES);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), SIGNUPS_PER_IP_PER_HOUR, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const validation = validateSignup(parsed.body);
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });
    const { firstName, lastName, email, phone } = validation.data;

    // Check for duplicate email (same normalized email that gets inserted)
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .limit(1);

    if (existingError) {
      console.error('[yourcastle-signup] Duplicate check failed:', existingError.code, existingError.message);
      return NextResponse.json({ error: RETRY_MESSAGE }, { status: 500 });
    }
    if (existing.length > 0) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility. A failed count must not read as 0.
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (countError || count === null) {
      console.error('[yourcastle-signup] Count failed:', countError?.code, countError?.message);
      return NextResponse.json({ error: RETRY_MESSAGE }, { status: 500 });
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
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
      }
      console.error('[yourcastle-signup] Insert failed:', insertError.code, insertError.message);
      return NextResponse.json({ error: RETRY_MESSAGE }, { status: 500 });
    }

    // Never throws, so a failed ping can't turn a saved signup into an error response.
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
    return NextResponse.json({ error: RETRY_MESSAGE }, { status: 500 });
  }
}
