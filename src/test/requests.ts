let ipSeq = 0;

/** A fresh client IP per request keeps the in-memory rate limiter from leaking between tests. */
export function uniqueIp(): string {
  ipSeq += 1;
  return `198.51.${Math.floor(ipSeq / 250)}.${(ipSeq % 250) + 1}`;
}

/** POST with a raw body (use for malformed JSON). Pass `x-forwarded-for` to pin the IP. */
export function postRaw(url: string, raw: string, headers: Record<string, string> = {}): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': uniqueIp(), ...headers },
    body: raw,
  });
}

export function postJson(url: string, body: unknown, headers: Record<string, string> = {}): Request {
  return postRaw(url, JSON.stringify(body), headers);
}

/** Body of the JSON sent to the stubbed global fetch on call `index`. */
export function fetchBody(fetchMock: { mock: { calls: unknown[][] } }, index = 0): Record<string, unknown> {
  const init = fetchMock.mock.calls[index]?.[1] as RequestInit | undefined;
  return JSON.parse(String(init?.body)) as Record<string, unknown>;
}
