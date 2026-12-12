import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml, readJsonObject, validateSignup } from '@/lib/validation';
import { sendTelegram } from '@/lib/notify';
import { logDbError } from '@/lib/db-error';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');
const SAVE_FAILED = "We couldn't save your signup. Please try again in a minute.";

/** Logs a Supabase failure (no row values) and returns a retryable 500. */
function dbFailure(step: string, err: { code?: string; message?: string } | null): Response {
  logDbError('yourcastle-signup', step, err);
  return NextResponse.json({ error: SAVE_FAILED }, { status: 500 });
}

export async function POST(request: Request) {
  try {
    // Generous per-IP cap (agents at one event share an IP); stops scripted spot-burning.
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 30, 10 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: 'Request body must be a JSON object' }, { status: 400 });
    const input = validateSignup(body);
    if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });
    const { firstName, lastName, email, phone } = input.data;

    // Check for duplicate email
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .limit(1);

    if (existingError) return dbFailure('duplicate check', existingError);
    if (existing.length > 0) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // Get current count to determine free deal eligibility. A failed count must not read as 0.
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });

    if (countError || count === null) return dbFailure('count', countError);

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

    if (insertError?.code === '23505') {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }
    if (insertError) return dbFailure('insert', insertError);

    // sendTelegram never throws, so a notification failure can't turn a saved signup into a 500
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    await sendTelegram(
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
    console.error('[yourcastle-signup] Unexpected error:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: SAVE_FAILED }, { status: 500 });
  }
}
