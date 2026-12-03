export type JsonObjectResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; status: 400 | 413; error: string };

/**
 * Reads a request body as a JSON object, refusing bodies over `maxBytes` (checked against
 * Content-Length first, then while streaming, so a missing or false header can't bypass it),
 * invalid JSON, and JSON that is not a plain object (null, arrays, strings).
 */
export async function readJsonObject(request: Request, maxBytes: number): Promise<JsonObjectResult> {
  const tooLarge = { ok: false, status: 413, error: `Request body is too large (max ${maxBytes} bytes)` } as const;
  if (Number(request.headers.get('content-length')) > maxBytes) return tooLarge;
  if (!request.body) return { ok: false, status: 400, error: 'Request body is required' };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return tooLarge;
    }
    chunks.push(value);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return { ok: false, status: 400, error: 'Request body must be valid JSON' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, status: 400, error: 'Request body must be a JSON object' };
  }
  return { ok: true, body: parsed as Record<string, unknown> };
}
