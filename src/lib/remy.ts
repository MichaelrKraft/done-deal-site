// Limits shared by /api/remy-chat (enforced) and MeetRemy (client trims history to fit).

export const MAX_USER_TEXT = 500;
export const MAX_HISTORY_ENTRIES = 20;
export const MAX_HISTORY_CHARS = 4000;

export interface RemyMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Keeps the most recent messages that fit both the entry and total-character limits the server enforces. */
export function trimHistory(
  history: RemyMessage[],
  maxEntries = MAX_HISTORY_ENTRIES,
  maxChars = MAX_HISTORY_CHARS,
): RemyMessage[] {
  const kept: RemyMessage[] = [];
  let chars = 0;
  for (let i = history.length - 1; i >= 0 && kept.length < maxEntries; i--) {
    chars += history[i].content.length;
    if (chars > maxChars) break;
    kept.unshift(history[i]);
  }
  return kept;
}

/** User-facing message for a failed Remy request, by HTTP status (0 = network failure). */
export function remyErrorMessage(status: number): string {
  if (status === 0) return "Couldn't reach Remy. Check your connection, then click the orb to try again.";
  if (status === 429) return 'Remy has hit the chat limit for now. Please try again later, or use the contact form.';
  if (status === 400) return "Remy couldn't take that question (it may be too long). Click the orb and try a shorter one.";
  if (status === 503) return 'Remy is offline right now. Please use the contact form instead.';
  return `Remy couldn't answer (error ${status}). Click the orb to try again.`;
}
