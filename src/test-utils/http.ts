import { NextRequest } from 'next/server';

let ipCounter = 0;

/** A fresh client IP per call so tests never share a rate-limit bucket (the limiter is per-process). */
export function uniqueIp(): string {
  ipCounter += 1;
  return `198.51.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}

export function jsonPost(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): NextRequest {
  return rawPost(url, JSON.stringify(body), headers);
}

export function rawPost(url: string, rawBody: string, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': uniqueIp(), ...headers },
    body: rawBody,
  });
}

/** Reads a response body as JSON typed loosely for assertions. */
export async function readJson(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}

/** Shared signup body; override fields per test. */
export function signupBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'Ada@Example.com',
    phone: '303-555-0100',
    ...overrides,
  };
}
