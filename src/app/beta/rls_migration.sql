-- NOT APPLIED. Review, then run once in the Supabase SQL editor for the project
-- that NEXT_PUBLIC_SUPABASE_URL points to.
--
-- Why: beta_migration.sql and contact_submissions_migration.sql DISABLE row level
-- security, so anyone holding the project's public anon key can read signup and
-- contact PII (names, emails, phones, IPs) through the REST API.
--
-- Safe for this site: every query in this repo uses the service-role client
-- (supabaseAdmin), and the service role bypasses RLS. No policies are added, so
-- the anon and authenticated roles get no access at all.
--
-- Check first (relrowsecurity = false means exposed):
--   select relname, relrowsecurity from pg_class
--   where relname in ('beta_brokerages', 'beta_signups', 'contact_submissions', 'yourcastle_signups');

alter table if exists beta_brokerages enable row level security;
alter table if exists beta_signups enable row level security;
alter table if exists contact_submissions enable row level security;
-- Legacy table from the original Your Castle event page (still written by /api/yourcastle/signup).
alter table if exists yourcastle_signups enable row level security;
