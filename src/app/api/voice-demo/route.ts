import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { pickString } from '@/lib/validation';

const GEMINI_TTS_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent';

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

  // Each call bills a Gemini TTS request; the page only ever sends one short greeting.
  const rate = checkRateLimit('voice-demo', getClientIp(request), 20, 60 * 60 * 1000);
  if (!rate.allowed) return rateLimitResponse(rate);

  const body: unknown = await request.json().catch(() => null);
  const text = pickString((body as { text?: unknown } | null)?.text, 500);
  if (!text) {
    return NextResponse.json({ error: 'text is required (max 500 characters)' }, { status: 400 });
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
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'TimeoutError';
    console.error('[voice-demo] Gemini TTS request failed:', timedOut ? 'timeout' : 'network error');
    return NextResponse.json({ error: 'TTS generation failed' }, { status: timedOut ? 504 : 502 });
  }

  if (!res.ok) {
    const err = await res.text();
    console.error('[voice-demo] Gemini TTS error:', err);
    return NextResponse.json({ error: 'TTS generation failed' }, { status: 502 });
  }

  let json: {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: { data: string; mimeType: string } }> };
    }>;
  };
  try {
    json = await res.json();
  } catch {
    console.error('[voice-demo] Gemini TTS returned a non-JSON body');
    return NextResponse.json({ error: 'TTS generation failed' }, { status: 502 });
  }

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
}
