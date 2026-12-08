export interface RemyMessage {
  role: 'user' | 'assistant';
  content: string;
}

// Must stay in sync with MAX_HISTORY_ENTRIES / MAX_HISTORY_CHARS in src/app/api/remy-chat/route.ts.
export const REMY_MAX_HISTORY_ENTRIES = 20;
export const REMY_MAX_HISTORY_CHARS = 4000;

/**
 * Keeps the most recent messages that fit the remy-chat API limits, so long conversations
 * keep working instead of failing with a 400 once history passes the cap.
 */
export function trimHistory(
  history: RemyMessage[],
  maxEntries = REMY_MAX_HISTORY_ENTRIES,
  maxChars = REMY_MAX_HISTORY_CHARS,
): RemyMessage[] {
  let chars = 0;
  let start = history.length;
  while (start > 0 && history.length - start < maxEntries) {
    const next = chars + history[start - 1].content.length;
    if (next > maxChars) break;
    chars = next;
    start -= 1;
  }
  return history.slice(start);
}
