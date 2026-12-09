/**
 * Escapes a user-supplied value for HTML text and quoted attributes.
 * Safe for Resend email HTML and Telegram `parse_mode: 'HTML'` (Telegram accepts
 * &amp; &lt; &gt; &quot; and numeric entities such as &#39;).
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
