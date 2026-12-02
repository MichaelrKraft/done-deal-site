import { NextRequest } from 'next/server';

let ipSeq = 0;

/** A fresh client IP per call, so the in-memory per-IP rate limiters never leak between tests. */
export function uniqueIp(): string {
  ipSeq += 1;
  return `10.${(ipSeq >> 16) & 255}.${(ipSeq >> 8) & 255}.${ipSeq & 255}`;
}

/**
 * Builds a POST NextRequest (a subclass of Request, so it suits both route signatures).
 * A string body is sent as-is, which lets tests send invalid JSON.
 */
export function postJson(url: string, body: unknown, ip: string = uniqueIp()): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/** Builds a JSON `Response` like the ones Gemini and Telegram return. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
