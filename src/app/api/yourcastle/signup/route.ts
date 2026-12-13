import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { escapeHtml, readJsonObject, validateSignup } from '@/lib/validation';
import { sendTelegramNotification } from '@/lib/telegram';

const FREE_DEAL_LIMIT = parseInt(process.env.YOURCASTLE_FREE_DEAL_LIMIT || '20') || 20;

export async function POST(request: Request) {
  try {
    // 30/hour per IP: generous because event attendees share venue Wi-Fi.
    const rl = checkRateLimit('yourcastle-signup', getClientIp(request), 30, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });

    const validation = validateSignup(body);
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });
    const { firstName, lastName, email, phone } = validation.data;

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

    if (insertError) throw insertError;

    // Best-effort: the signup is already saved, so a Telegram failure must not fail the request.
    const dealStatus = gotFreeDeal ? `✅ FREE DEAL — Spot #${spotNumber}` : `📋 Waitlisted (no free deal)`;
    void sendTelegramNotification(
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
    // code + message only: Postgres `details` can echo the submitted email.
    const e = error as { code?: string; message?: string } | null;
    console.error('[yourcastle-signup] failed:', e?.code ?? '', e?.message ?? 'unknown');
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
