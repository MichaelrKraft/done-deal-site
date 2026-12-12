/**
 * Logs a Supabase/PostgREST failure with code + message only. The error's `details` field can
 * echo row values (e.g. "Key (email)=(a@b.com) already exists"), so it is never logged.
 * A null error means the query "succeeded" with an unusable result (e.g. a null count).
 */
export function logDbError(tag: string, step: string, err: { code?: string; message?: string } | null): void {
  console.error(`[${tag}] ${step} failed:`, err?.code ?? 'no-code', err?.message ?? 'null result');
}
