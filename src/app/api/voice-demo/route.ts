import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { isOriginAllowed } from '@/lib/origin';
import { readJsonObject } from '@/lib/request-body';
import { pickString } from '@/lib/validate';

const GEMINI_TTS_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent';

// This route had no origin check, rate limit or length cap: anyone could POST unlimited text and
// spend Gemini TTS credit. Limits mirror /api/remy-chat (500 chars, 10/hour per IP, 20 s timeout).
const MAX_TEXT = 500;
const MAX_BODY_BYTES = 4096;
const GEMINI_TIMEOUT_MS = 20_000;

// PCM L16 @ 24kHz mono → WAV buffer
function pcmToWav(pcm: Buffer): Buffer {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcm.length;
  const headerSize = 44;

  const wav = Buffer.alloc(headerSize + dataSize);
  let offset = 0;

  wav.write('RIFF', offset); offset += 4;
  wav.writeUInt32LE(36 + dataSize, offset); offset += 4;
  wav.write('WAVE', offset); offset += 4;
  wav.write('fmt ', offset); offset += 4;
  wav.writeUInt32LE(16, offset); offset += 4;          // PCM chunk size
  wav.writeUInt16LE(1, offset); offset += 2;           // PCM format
  wav.writeUInt16LE(numChannels, offset); offset += 2;
  wav.writeUInt32LE(sampleRate, offset); offset += 4;
  wav.writeUInt32LE(byteRate, offset); offset += 4;
  wav.writeUInt16LE(blockAlign, offset); offset += 2;
  wav.writeUInt16LE(bitsPerSample, offset); offset += 2;
  wav.write('data', offset); offset += 4;
  wav.writeUInt32LE(dataSize, offset); offset += 4;
  pcm.copy(wav, offset);

  return wav;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'TTS not configured' }, { status: 503 });
  }

  if (!isOriginAllowed(request.headers.get('origin'))) {
    return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  }

  try {
    const rl = checkRateLimit('voice-demo', getClientIp(request), 10, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const parsed = await readJsonObject(request, MAX_BODY_BYTES);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

    const text = pickString(parsed.body.text, MAX_TEXT, true);
    if (!text) {
      return NextResponse.json({ error: `text is required (max ${MAX_TEXT} characters)` }, { status: 400 });
    }

    let res: Response;
    try {
      res = await fetch(`${GEMINI_TTS_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Aoede' },
              },
            },
          },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        console.error('[voice-demo] Gemini TTS timeout');
        return NextResponse.json({ error: 'Upstream timeout' }, { status: 504 });
      }
      throw err;
    }

    if (!res.ok) {
      // Status only: the provider body is not useful to log and may echo the request.
      console.error('[voice-demo] Gemini TTS non-OK:', res.status);
      return NextResponse.json({ error: 'TTS generation failed' }, { status: 502 });
    }

    const json = await res.json() as {
      candidates?: Array<{
        content?: { parts?: Array<{ inlineData?: { data: string; mimeType: string } }> };
      }>;
    };

    const inlineData = json.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      return NextResponse.json({ error: 'No audio in response' }, { status: 502 });
    }

    const pcm = Buffer.from(inlineData.data, 'base64');
    const wav = pcmToWav(pcm);

    return new NextResponse(wav.buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    console.error('[voice-demo] Unexpected error:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
