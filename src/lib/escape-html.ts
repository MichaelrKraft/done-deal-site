/**
 * Escapes a value for HTML text and quoted attribute contexts (emails, Telegram HTML messages).
 * Covers & < > " ' so user input can't close an attribute or open a tag.
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
