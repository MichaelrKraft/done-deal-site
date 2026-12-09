import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { isOriginAllowed } from '@/lib/origin';
import { pickString } from '@/lib/validate';

const GEMINI_TTS_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent';
const GEMINI_TIMEOUT_MS = 20_000;
const MAX_TEXT = 500;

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

/** Calls Gemini TTS for `text`; returns the upstream Response (throws on network error or timeout). */
function requestTts(apiKey: string, text: string): Promise<Response> {
  return fetch(`${GEMINI_TTS_URL}?key=${apiKey}`, {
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
}

// Guard order matters: origin, rate limit and validation all run before the paid Gemini call.
export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'TTS not configured' }, { status: 503 });
    }

    if (!isOriginAllowed(request.headers.get('origin'))) {
      return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
    }

    const rl = checkRateLimit('voice-demo', getClientIp(request), 10, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const text = typeof body === 'object' && body !== null
      ? pickString((body as Record<string, unknown>).text, MAX_TEXT)
      : null;
    if (!text) {
      return NextResponse.json(
        { error: `text is required (max ${MAX_TEXT} characters)` },
        { status: 400 },
      );
    }

    let res: Response;
    try {
      res = await requestTts(apiKey, text);
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        console.error('[voice-demo] Gemini TTS timeout');
        return NextResponse.json({ error: 'Upstream timeout' }, { status: 504 });
      }
      throw err;
    }

    if (!res.ok) {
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

    const wav = pcmToWav(Buffer.from(inlineData.data, 'base64'));

    return new NextResponse(wav.buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    console.error('[voice-demo] Unexpected error:', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
