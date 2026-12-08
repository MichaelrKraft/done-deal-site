import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REMY_MAX_HISTORY_CHARS,
  REMY_MAX_HISTORY_ENTRIES,
  trimHistory,
  type RemyMessage,
} from '@/lib/remy-history';

function conversation(count: number, size = 10): RemyMessage[] {
  return Array.from({ length: count }, (_, i) => ({
    role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
    content: `${i}:`.padEnd(size, 'x'),
  }));
}

describe('trimHistory', () => {
  it('returns an empty history unchanged', () => {
    assert.deepEqual(trimHistory([]), []);
  });

  it('returns a short history whole', () => {
    const history = conversation(5);
    assert.deepEqual(trimHistory(history), history);
  });

  it('43aa0e8: a long conversation (11 questions + 11 answers) is cut to the newest 20 entries', () => {
    const history = conversation(22);
    const trimmed = trimHistory(history);
    assert.equal(trimmed.length, REMY_MAX_HISTORY_ENTRIES);
    assert.deepEqual(trimmed, history.slice(2));
  });

  it('43aa0e8: keeps the newest messages that fit the character cap', () => {
    const history = conversation(10, 1000);
    const trimmed = trimHistory(history);
    assert.equal(trimmed.length, 4);
    assert.deepEqual(trimmed, history.slice(-4));
    assert.equal(trimmed.reduce((n, m) => n + m.content.length, 0) <= REMY_MAX_HISTORY_CHARS, true);
  });

  it('stops at the first message that does not fit instead of skipping to older small ones', () => {
    const history: RemyMessage[] = [
      { role: 'user', content: 'a' },
      { role: 'assistant', content: 'b'.repeat(3000) },
      { role: 'user', content: 'c'.repeat(2000) },
      { role: 'assistant', content: 'd' },
    ];
    assert.deepEqual(trimHistory(history), [history[2], history[3]]);
  });

  it('returns nothing when even the newest message is over the cap', () => {
    assert.deepEqual(trimHistory([{ role: 'user', content: 'x'.repeat(REMY_MAX_HISTORY_CHARS + 1) }]), []);
  });

  it('honours custom limits', () => {
    assert.equal(trimHistory(conversation(10), 3, 1000).length, 3);
    assert.equal(trimHistory(conversation(10, 10), 100, 25).length, 2);
  });
});
