import { describe, expect, it } from 'vitest';
import {
  MAX_HISTORY_CHARS,
  MAX_HISTORY_ENTRIES,
  remyErrorMessage,
  trimHistory,
  type RemyMessage,
} from '@/lib/remy';

const msg = (i: number, len = 10): RemyMessage => ({
  role: i % 2 === 0 ? 'user' : 'assistant',
  content: `${i}`.padEnd(len, 'x'),
});
const thread = (n: number, len = 10) => Array.from({ length: n }, (_, i) => msg(i, len));
const totalChars = (h: RemyMessage[]) => h.reduce((sum, m) => sum + m.content.length, 0);

describe('trimHistory', () => {
  it('returns an empty list for an empty history', () => {
    expect(trimHistory([])).toEqual([]);
  });

  it('keeps everything, in order, when under both limits', () => {
    const h = thread(6);
    expect(trimHistory(h)).toEqual(h);
  });

  it('does not mutate its input', () => {
    const h = thread(30);
    const copy = [...h];
    trimHistory(h);
    expect(h).toEqual(copy);
  });

  it('keeps only the newest entries when over the entry limit', () => {
    const h = thread(MAX_HISTORY_ENTRIES + 7);
    const kept = trimHistory(h);
    expect(kept).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(kept[0]).toBe(h[7]);
    expect(kept[kept.length - 1]).toBe(h[h.length - 1]);
  });

  it('keeps exactly the entry limit and drops nothing', () => {
    const h = thread(MAX_HISTORY_ENTRIES);
    expect(trimHistory(h)).toEqual(h);
  });

  it('drops the oldest messages when over the character limit', () => {
    const h = thread(10, 500); // 5000 chars
    const kept = trimHistory(h);
    expect(totalChars(kept)).toBeLessThanOrEqual(MAX_HISTORY_CHARS);
    expect(kept).toHaveLength(8);
    expect(kept[0]).toBe(h[2]);
  });

  it('accepts a total of exactly the character limit', () => {
    const h = thread(4, MAX_HISTORY_CHARS / 4);
    expect(trimHistory(h)).toEqual(h);
  });

  it('returns a contiguous newest suffix: an oversized newest message empties the history', () => {
    const h = [msg(0, 5), msg(1, 5), msg(2, MAX_HISTORY_CHARS + 1)];
    expect(trimHistory(h)).toEqual([]);
  });

  it('does not skip an oversized middle message to keep older ones', () => {
    const h = [msg(0, 5), msg(1, MAX_HISTORY_CHARS + 1), msg(2, 5)];
    expect(trimHistory(h)).toEqual([h[2]]);
  });

  it('honours custom limits', () => {
    expect(trimHistory(thread(5), 2, 1000)).toEqual(thread(5).slice(3));
    expect(trimHistory(thread(5, 10), 10, 25)).toEqual(thread(5, 10).slice(3));
  });

  it('always satisfies the limits the server enforces, whatever the history size', () => {
    for (const [n, len] of [[50, 10], [25, 300], [3, 3000], [100, 1], [21, 199]]) {
      const kept = trimHistory(thread(n, len));
      expect(kept.length).toBeLessThanOrEqual(MAX_HISTORY_ENTRIES);
      expect(totalChars(kept)).toBeLessThanOrEqual(MAX_HISTORY_CHARS);
    }
  });
});

describe('remyErrorMessage', () => {
  it('has a distinct, specific message for network failure, 429, 400 and 503', () => {
    const messages = [0, 429, 400, 503].map(remyErrorMessage);
    expect(new Set(messages).size).toBe(4);
    expect(remyErrorMessage(0)).toMatch(/reach Remy/);
    expect(remyErrorMessage(429)).toMatch(/chat limit/);
    expect(remyErrorMessage(400)).toMatch(/too long/);
    expect(remyErrorMessage(503)).toMatch(/offline/);
  });

  it('includes the status for other errors and always tells the user what to do next', () => {
    expect(remyErrorMessage(502)).toContain('502');
    for (const status of [0, 400, 429, 500, 502, 503]) {
      expect(remyErrorMessage(status)).toMatch(/click the orb|contact form/i);
    }
  });
});
