import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.GOOGLE_AI_API_KEY = 'test-key';

const { POST: voiceDemo } = await import('../src/app/api/voice-demo/route.ts');
const { POST: contact } = await import('../src/app/api/contact/route.ts');
const { POST: betaSignup } = await import('../src/app/api/beta/[slug]/signup/route.ts');
const { POST: castleSignup } = await import('../src/app/api/yourcastle/signup/route.ts');

let ipCounter = 0;
// Unique IP per call so one test's rate-limit usage never leaks into another.
const post = (body: string, ip = `10.0.0.${++ipCounter}`) =>
  new Request('http://localhost/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body,
  });
const betaParams = { params: Promise.resolve({ slug: 'demo' }) };

test('voice-demo: malformed JSON, missing and oversized text -> 400 (was uncaught 500)', async () => {
  for (const body of ['{nope', '{}', '{"text":"   "}', `{"text":"${'x'.repeat(501)}"}`]) {
    // NextRequest is a Request subclass; the handler only reads headers/json.
    const res = await voiceDemo(post(body) as never);
    assert.equal(res.status, 400, body.slice(0, 20));
  }
});

test('voice-demo: per-IP rate limit kicks in at 21st request', async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 21; i++) statuses.push((await voiceDemo(post('{}', '9.9.9.9') as never)).status);
  assert.equal(statuses.slice(0, 20).every((s) => s === 400), true);
  assert.equal(statuses[20], 429);
});

test('contact: malformed JSON -> 400 (was 500); honeypot -> silent 200; invalid email -> 400', async () => {
  assert.equal((await contact(post('{nope'))).status, 400);
  assert.equal((await contact(post('{"website":"http://spam"}'))).status, 200);
  const bad = await contact(post(JSON.stringify({ name: 'A', email: 'nope', message: 'hi' })));
  assert.equal(bad.status, 400);
});

test('signups: malformed JSON, non-string email and bad email -> 400 before any DB call', async () => {
  const cases = ['{nope', JSON.stringify({ firstName: 'A', lastName: 'B', email: 5, phone: '3035550142' }),
    JSON.stringify({ firstName: 'A', lastName: 'B', email: 'x', phone: '3035550142' })];
  for (const body of cases) {
    assert.equal((await betaSignup(post(body), betaParams)).status, 400, `beta ${body.slice(0, 20)}`);
    assert.equal((await castleSignup(post(body))).status, 400, `castle ${body.slice(0, 20)}`);
  }
});
