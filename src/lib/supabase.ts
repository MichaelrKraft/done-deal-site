import { createClient } from '@supabase/supabase-js';

// Placeholders allow build to succeed when env vars aren't set.
// API routes will fail at runtime if env vars are missing, but the page renders fine.
// Server-only: the service-role key bypasses RLS. Never import this from a client component.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'placeholder-service-key';

export const supabaseAdmin = createClient(url, serviceKey);
