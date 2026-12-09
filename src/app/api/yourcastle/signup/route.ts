import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { validateSignup } from '@/lib/validate';
import { escapeHtml } from '@/lib/escape-html';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20');
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const SERVER_ERROR = 'Something went wrong. Please try again.';

/** Best-effort Telegram ping; never throws, so it cannot fail a saved signup. */
async function sendTelegramNotification(text: string) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) console.error('[yourcastle-signup] Telegram non-OK:', res.status);
  } catch (err) {
    console.error('[yourcastle-signup] Telegram failed:', err instanceof Error ? err.name : 'unknown');
  }
}

// Order matters: rate limit and validation run before any database read, insert or message.
export async function POST(request: Request) {
  try {
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 5, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const result = validateSignup(body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    const { firstName, lastName, email, phone } = result.data;

    // maybeSingle: zero rows is data=null with no error; a real failure sets error.
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (existingError) {
      console.error('[yourcastle-signup] Duplicate check failed:', existingError.code);
      return NextResponse.json({ error: SERVER_ERROR }, { status: 500 });
    }
    if (existing) {
      return NextResponse.json({ error: 'This email has already claimed a spot.' }, { status: 409 });
    }

    // A failed count must not read as 0 (that would hand out free deal #1 again).
    const { count, error: countError } = await supabaseAdmin
      .from('yourcastle_signups')
      .select('*', { count: 'exact', head: true });
    if (countError || count === null) {
      console.error('[yourcastle-signup] Count failed:', countError?.code ?? 'null count');
      return NextResponse.json({ error: SERVER_ERROR }, { status: 500 });
    }

    const gotFreeDeal = count < FREE_DEAL_LIMIT;
    const spotNumber = count + 1;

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
      console.error('[yourcastle-signup] Insert failed:', insertError.code);
      return NextResponse.json({ error: SERVER_ERROR }, { status: 500 });
    }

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
  } catch (err) {
    console.error('[yourcastle-signup] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json({ error: SERVER_ERROR }, { status: 500 });
  }
}
